#!/usr/bin/env python3
"""Sangam Order Desk v1 — local, no external dependencies.
Run: python3 app.py  then open http://127.0.0.1:8765
Data stays in sangam_order_desk.db beside this file. Customer codes only.
WhatsApp webhook: GET/POST /webhooks/whatsapp (verify token from env WHATSAPP_VERIFY_TOKEN).
No customer messages are sent by this app.
"""
import json, os, re, sqlite3
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

BASE = Path(__file__).resolve().parent
DB = BASE / "sangam_order_desk.db"
CAT = json.loads((BASE / "catalogue.json").read_text())
VERIFY_TOKEN = os.environ.get("WHATSAPP_VERIFY_TOKEN", "")

ALIASES = [
    (r"besleri|bislary|bisleri", "Bisleri packaged drinking water", "Confirm bottle size and bottles per case/pkt"),
    (r"white\s*bord\s*marketer|whiteboard\s*marker", "Whiteboard Marker", "Confirm colour and brand"),
    (r"c\s*fold\s*tissue", "C-Fold Tissue", "Confirm packets per box"),
    (r"tissu\s*napkin|tissue\s*napkin", "Tissue Napkin", "Confirm packets per bundle"),
    (r"kichan\s*wipe|kitchen\s*wipe", "Kitchen Wipe", "Confirm type/pack"),
    (r"coffe\s*mixing\s*stick|coffee\s*mixing\s*stick", "Coffee Mixing Stick", "Confirm pack count"),
    (r"nescoffee|nescafe", "Nescafe Coffee", "Confirm weight/type"),
    (r"twings|twinings", "Twinings Lemon Tea (probable)", "Confirm brand and pack count"),
    (r"a4\s*copier|a4\s*paper|xerox\s*sheet", "Copier Paper A4", "Confirm brand, GSM, packets per box"),
    (r"a3\s*copier|a3\s*paper", "Copier Paper A3", "Confirm brand, GSM, packets per box"),
    (r"parle\s*g", "Parle-G Biscuits", "Confirm pack size"),
    (r"bourbon", "Bourbon Biscuits", "Confirm pack size"),
    (r"sugar", "Sugar", "Confirm packet weight"),
    (r"wooden\s*spoon", "Wooden Spoon", "Confirm pack count"),
    (r"voucher\s*file", "Voucher File", "Confirm exact file; photo orders need human check"),
    (r"lemon\s*squeezer", "Lemon Squeezer", ""),
    (r"water\s*cup", "Paper Cup - water", "Confirm size/pack"),
    (r"tea\s*cup", "Paper Cup - tea", "Confirm size/pack"),
    (r"red\s*pen", "Red Pen", "Confirm brand/model"),
    (r"both\s*cloth", "Two cleaning cloth types (from photo)", "Which two cloth types?"),
    (r"water\s*bottles?", "Packaged Drinking Water", "Confirm brand and bottle size"),
]
UNITS = r"(case|cases|box|boxes|pkt|pkts|packet|packets|nos|no|bundle|bundles|bottle|bottles|can|roll|rolls)"

def db():
    con = sqlite3.connect(DB); con.row_factory = sqlite3.Row
    con.executescript("""
    CREATE TABLE IF NOT EXISTS customer_rates(customer_code TEXT, item TEXT, unit TEXT, default_rate REAL, last_rate REAL, updated_at TEXT DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(customer_code,item,unit));
    CREATE TABLE IF NOT EXISTS rate_history(id INTEGER PRIMARY KEY, customer_code TEXT, item TEXT, unit TEXT, old_rate REAL, new_rate REAL, stored_as_default INTEGER, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
    CREATE TABLE IF NOT EXISTS orders(id INTEGER PRIMARY KEY, customer_code TEXT, raw_text TEXT, lines_json TEXT, status TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
    CREATE TABLE IF NOT EXISTS inbox(id INTEGER PRIMARY KEY, message_id TEXT UNIQUE, sender_code TEXT, kind TEXT, body TEXT, raw_json TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
    """)
    return con

def parse_order(text):
    lines = []
    for raw in re.split(r"[\n;]+", text):
        raw = raw.strip(" -•\t")
        if not raw: continue
        low = raw.lower()
        # colour-split markers: Red=6 Black=6 Blue=6
        colours = re.findall(r"(red|black|blue|green)\s*=\s*(\d+(?:\.\d+)?)", low)
        if colours and "marker" in low or colours and "marketer" in low:
            for colour, qty in colours:
                lines.append({"customer_text": raw, "item": f"Whiteboard Marker {colour.title()}", "qty": float(qty), "unit": "nos", "status": "Needs confirmation", "question": "Confirm brand"})
            continue
        qty_m = re.search(r"(\d+(?:\.\d+)?)\s*(?:x\s*)?" + UNITS + r"\b", low) or re.search(r"(?:add|send)\s+(\d+(?:\.\d+)?)\b", low)
        qty = float(qty_m.group(1)) if qty_m else None
        unit = (qty_m.group(2) if qty_m and qty_m.lastindex and qty_m.lastindex >= 2 and qty_m.group(2) else ("nos" if qty_m else ""))
        unit = {"cases":"case","boxes":"box","pkts":"pkt","packets":"pkt","packet":"pkt","bundles":"bundle","bottles":"bottle","rolls":"roll","no":"nos"}.get(unit, unit)
        item, question = None, ""
        for pat, standard, q in ALIASES:
            if re.search(pat, low):
                item, question = standard, q; break
        if item and "Bisleri" in item:
            size = re.search(r"(250|500|1000|1\s*ltr|1\s*litre)", low)
            if size: item = f"Bisleri Water {size.group(1).replace(' ','')} ml" if size.group(1) in ("250","500") else "Bisleri Water 1 litre"
        if not item:
            # catalogue name containment match
            best = None
            for p in CAT["products"]:
                name = (p["name"] or "").lower()
                if len(name) > 4 and name in low:
                    if best is None or len(name) > len(best["name"]): best = p
            if best: item, question = best["name"], best.get("clarification") or ""
        status = "Ready to review"
        if not item: item, status, question = "Unmatched item", "Needs confirmation", "Which Sangam product is this?"
        if qty is None: status, question = "Needs confirmation", (question + " Quantity missing.").strip()
        if not unit: status, question = "Needs confirmation", (question + " Unit missing (case/box/pkt/nos?).").strip()
        if question: status = "Needs confirmation"
        lines.append({"customer_text": raw, "item": item, "qty": qty, "unit": unit, "status": status, "question": question})
    return lines

HTML = """<!doctype html><html><head><meta charset=utf-8><title>Sangam Order Desk</title>
<style>body{font-family:Arial;margin:24px;color:#17365d}textarea{width:100%;height:130px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #b4c6e7;padding:7px}input{width:90px}.warn{background:#fff2cc}button{background:#2e75b6;color:white;border:0;padding:10px 16px;border-radius:8px;margin:6px 4px}@media print{button,textarea,#controls{display:none}}</style></head>
<body><h1>Sangam Order Desk v1</h1><p>Customer codes only. No automatic customer messages. Rates are customer-specific.</p>
<div id=controls><label>Customer code <input id=customer value=CUST-001></label>
<textarea id=raw placeholder="Paste WhatsApp order here, one item per line"></textarea><br>
<button onclick=parseOrder()>Read order</button><button onclick=saveOrder()>Save order</button><button onclick=window.print()>Print bill draft</button></div>
<div id=out></div><h2>Saved orders</h2><div id=orders></div>
<script>
let lines=[];
async function parseOrder(){let r=await fetch('/api/parse',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({customer:customer.value,text:raw.value})});lines=await r.json();render()}
function render(){out.innerHTML='<table><tr><th>Customer wrote</th><th>Item</th><th>Qty</th><th>Unit</th><th>Previous rate</th><th>Billing rate</th><th>Status / question</th></tr>'+lines.map((l,i)=>`<tr class="${l.status.includes('Needs')?'warn':''}"><td>${l.customer_text}</td><td>${l.item}</td><td><input value="${l.qty??''}" onchange="lines[${i}].qty=parseFloat(this.value)"></td><td>${l.unit}</td><td>${l.previous_rate??''}</td><td><input value="${l.rate??''}" onchange="rateChanged(${i},this.value)"></td><td>${l.status}<br>${l.question||''}</td></tr>`).join('')+'</table>'}
function rateChanged(i,v){let n=parseFloat(v);let old=lines[i].previous_rate;lines[i].rate=n;lines[i].store_default=false;if(old!=null&&n!==old){lines[i].store_default=confirm('Price changed. Store this updated price as the default for this customer?\\nYes = update customer default and keep history. No = this bill only.')}}
async function saveOrder(){let r=await fetch('/api/orders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({customer:customer.value,text:raw.value,lines})});alert(await r.text());loadOrders()}
async function loadOrders(){let r=await fetch('/api/orders');let o=await r.json();orders.innerHTML=o.map(x=>`<p>#${x.id} ${x.customer_code} ${x.status} ${x.created_at}</p>`).join('')}
loadOrders();
</script></body></html>"""

class H(BaseHTTPRequestHandler):
    def send_json(self, obj, code=200):
        body = json.dumps(obj).encode(); self.send_response(code)
        self.send_header("Content-Type", "application/json"); self.send_header("Content-Length", str(len(body))); self.end_headers(); self.wfile.write(body)
    def body_json(self):
        return json.loads(self.rfile.read(int(self.headers.get("Content-Length", 0))) or b"{}")
    def do_GET(self):
        u = urlparse(self.path)
        if u.path == "/":
            body = HTML.encode(); self.send_response(200); self.send_header("Content-Type", "text/html; charset=utf-8"); self.send_header("Content-Length", str(len(body))); self.end_headers(); self.wfile.write(body)
        elif u.path == "/health": self.send_json({"status": "ok", "products": len(CAT["products"])})
        elif u.path == "/api/orders":
            con = db(); rows = [dict(r) for r in con.execute("SELECT id,customer_code,status,created_at FROM orders ORDER BY id DESC LIMIT 50")]; con.close(); self.send_json(rows)
        elif u.path == "/webhooks/whatsapp":
            q = parse_qs(u.query)
            if q.get("hub.mode", [""])[0] == "subscribe" and VERIFY_TOKEN and q.get("hub.verify_token", [""])[0] == VERIFY_TOKEN:
                body = q.get("hub.challenge", [""])[0].encode(); self.send_response(200); self.send_header("Content-Type", "text/plain"); self.send_header("Content-Length", str(len(body))); self.end_headers(); self.wfile.write(body)
            else: self.send_response(403); self.end_headers()
        else: self.send_response(404); self.end_headers()
    def do_POST(self):
        u = urlparse(self.path); data = self.body_json(); con = db()
        if u.path == "/api/parse":
            lines = parse_order(data.get("text", ""))
            for l in lines:
                row = con.execute("SELECT default_rate,last_rate FROM customer_rates WHERE customer_code=? AND item=? AND unit=?", (data.get("customer", ""), l["item"], l["unit"])).fetchone()
                l["previous_rate"] = row["default_rate"] if row else None
                l["rate"] = l["previous_rate"]
            con.close(); self.send_json(lines)
        elif u.path == "/api/orders":
            cur = con.execute("INSERT INTO orders(customer_code,raw_text,lines_json,status) VALUES(?,?,?,?)", (data["customer"], data.get("text", ""), json.dumps(data["lines"]), "Needs confirmation" if any("Needs" in l.get("status", "") for l in data["lines"]) else "Ready to review"))
            for l in data["lines"]:
                if l.get("rate") is None: continue
                old = l.get("previous_rate"); store = bool(l.get("store_default"))
                if old is not None and float(l["rate"]) != float(old):
                    con.execute("INSERT INTO rate_history(customer_code,item,unit,old_rate,new_rate,stored_as_default) VALUES(?,?,?,?,?,?)", (data["customer"], l["item"], l["unit"], old, l["rate"], int(store)))
                if old is None or store:
                    con.execute("INSERT INTO customer_rates(customer_code,item,unit,default_rate,last_rate) VALUES(?,?,?,?,?) ON CONFLICT(customer_code,item,unit) DO UPDATE SET default_rate=excluded.default_rate,last_rate=excluded.last_rate,updated_at=CURRENT_TIMESTAMP", (data["customer"], l["item"], l["unit"], l["rate"], l["rate"]))
                else:
                    con.execute("UPDATE customer_rates SET last_rate=?,updated_at=CURRENT_TIMESTAMP WHERE customer_code=? AND item=? AND unit=?", (l["rate"], data["customer"], l["item"], l["unit"]))
            con.commit(); con.close(); self.send_json({"saved_order_id": cur.lastrowid})
        elif u.path == "/webhooks/whatsapp":
            count = 0
            for entry in data.get("entry", []):
                for change in entry.get("changes", []):
                    for m in change.get("value", {}).get("messages", []):
                        body = (m.get("text") or {}).get("body", "") or f"[{m.get('type','message')} received - human check]"
                        try:
                            con.execute("INSERT INTO inbox(message_id,sender_code,kind,body,raw_json) VALUES(?,?,?,?,?)", (m.get("id"), "WHATSAPP-SENDER", m.get("type", ""), body, json.dumps(m))); count += 1
                        except sqlite3.IntegrityError: pass
            con.commit(); con.close(); self.send_json({"received": count})
        else: con.close(); self.send_response(404); self.end_headers()
    def log_message(self, *args): pass

if __name__ == "__main__":
    db().close(); print("Sangam Order Desk: http://127.0.0.1:8765")
    ThreadingHTTPServer(("127.0.0.1", 8765), H).serve_forever()
