const ALIASES = [
  [/besleri|bislary|bisleri/i, "Bisleri packaged drinking water", "Confirm bottle size and bottles per case/pkt"],
  [/white\s*bord\s*marketer|whiteboard\s*marker/i, "Whiteboard Marker", "Confirm colour and brand"],
  [/c\s*fold\s*tissue/i, "C-Fold Tissue", "Confirm packets per box"],
  [/tissu\s*napkin|tissue\s*napkin/i, "Tissue Napkin", "Confirm packets per bundle"],
  [/kichan\s*wipe|kitchen\s*wipe/i, "Kitchen Wipe", "Confirm type/pack"],
  [/coffe\s*mixing\s*stick|coffee\s*mixing\s*stick/i, "Coffee Mixing Stick", "Confirm pack count"],
  [/nescoffee|nescafe/i, "Nescafe Coffee", "Confirm weight/type"],
  [/twings|twinings/i, "Twinings Lemon Tea (probable)", "Confirm brand and pack count"],
  [/jk.*a4|a4.*copier|copier.*a4|a4\s*paper|a4\s*sheet|xerox\s*sheet/i, "Copier Paper A4", "Confirm brand, GSM, packets per box"],
  [/a3\s*copier|a3\s*paper/i, "Copier Paper A3", "Confirm brand, GSM, packets per box"],
  [/parle\s*g/i, "Parle-G Biscuits", "Confirm pack size"],
  [/bourbon/i, "Bourbon Biscuits", "Confirm pack size"],
  [/sugar/i, "Sugar", "Confirm packet weight"],
  [/wooden\s*spoon/i, "Wooden Spoon", "Confirm pack count"],
  [/voucher\s*file/i, "Voucher File", "Confirm exact file; photo orders need human check"],
  [/lemon\s*squeezer/i, "Lemon Squeezer", ""],
  [/water\s*cup/i, "Paper Cup - water", "Confirm size/pack"],
  [/tea\s*cup/i, "Paper Cup - tea", "Confirm size/pack"],
  [/red\s*pen/i, "Red Pen", "Confirm brand/model"],
  [/both\s*cloth/i, "Two cleaning cloth types (from photo)", "Which two cloth types?"],
  [/water\s*bottles?/i, "Packaged Drinking Water", "Confirm brand and bottle size"]
];
const UNIT_RE = /(\d+(?:\.\d+)?)\s*(?:x\s*)?(case|cases|box|boxes|pkt|pkts|packet|packets|nos|no|bundle|bundles|bottle|bottles|can|roll|rolls|ream|reams|kg)\b/i;


function splitOrderText(text) {
  let t = String(text || "");
  const nums = {one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,fifteen:15,twenty:20,thirty:30,forty:40,fifty:50,hundred:100};
  t = t.replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|hundred)\b/gi, m => nums[m.toLowerCase()]);
  t = t.replace(/\b(please|kindly|send|add|also|need|want|order|namaste|hello|hi)\b/gi, " ");
  // split on commas, 'and', 'then', full stops
  let parts = t.split(/[,;\n.]+|\band\b|\bthen\b/i).map(s=>s.trim()).filter(Boolean);
  // further split a part containing two quantity+unit groups
  const out = [];
  for (const part of parts) {
    const hits = [...part.matchAll(/(\d+(?:\.\d+)?)\s*(case|cases|box|boxes|pkt|pkts|packet|packets|nos|bundle|bundles|bottle|bottles|can|roll|rolls|ream|reams|kg)\b/gi)];
    if (hits.length > 1) {
      let start = 0;
      for (let i=1;i<hits.length;i++) {
        // item name for next chunk usually precedes its quantity; split midway heuristic: at last word boundary before quantity after previous unit
        const prevEnd = hits[i-1].index + hits[i-1][0].length;
        const between = part.slice(prevEnd, hits[i].index).trim();
        const cut = prevEnd + part.slice(prevEnd).indexOf(between);
        out.push(part.slice(start, cut).trim()); start = cut;
      }
      out.push(part.slice(start).trim());
    } else out.push(part);
  }
  return out.filter(Boolean);
}

function parseOrder(text) {
  const lines = [];
  for (const raw0 of splitOrderText(text)) {
    const raw = raw0.trim().replace(/^[-•\s]+/, "");
    if (!raw || /^test order/i.test(raw) || /^hi+\.?$/i.test(raw)) continue;
    const low = raw.toLowerCase();
    const colours = [...low.matchAll(/(red|black|blue|green)\s*=\s*(\d+(?:\.\d+)?)/g)];
    if (colours.length && /marker|marketer/.test(low)) {
      for (const [, colour, qty] of colours) lines.push({ customer_text: raw, item: `Whiteboard Marker ${colour[0].toUpperCase()}${colour.slice(1)}`, qty: Number(qty), unit: "nos", status: "Needs confirmation", question: "Confirm brand" });
      continue;
    }
    const m = raw.match(UNIT_RE) || raw.match(/(?:add|send)\s+(\d+(?:\.\d+)?)\b/i);
    const qty = m ? Number(m[1]) : null;
    let unit = m && m[2] ? m[2].toLowerCase() : (m ? "nos" : "");
    unit = ({ cases: "case", boxes: "box", pkts: "pkt", packets: "pkt", packet: "pkt", bundles: "bundle", bottles: "bottle", rolls: "roll", reams: "ream", no: "nos" })[unit] || unit;
    let item = null, question = "";
    for (const [re, standard, q] of ALIASES) if (re.test(raw)) { item = standard; question = q; break; }
    if (item && item.includes("Bisleri")) {
      const size = low.match(/(250|500|1000|1\s*ltr|1\s*litre)/);
      if (size) item = (size[1] === "250" || size[1] === "500") ? `Bisleri Water ${size[1]} ml` : "Bisleri Water 1 litre";
    }
    let status = "Ready to review";
    if (!item) { item = "Unmatched item"; status = "Needs confirmation"; question = "Which Sangam product is this?"; }
    if (qty === null) { status = "Needs confirmation"; question = `${question} Quantity missing.`.trim(); }
    if (!unit) { status = "Needs confirmation"; question = `${question} Unit missing (case/box/pkt/nos?).`.trim(); }
    if (question) status = "Needs confirmation";
    lines.push({ customer_text: raw, item, qty, unit, status, question });
  }
  return lines;
}

async function ensureTables(env) {
  await env.DB.batch([
    env.DB.prepare("CREATE TABLE IF NOT EXISTS inbox (id INTEGER PRIMARY KEY AUTOINCREMENT, message_id TEXT UNIQUE, kind TEXT, body TEXT, raw_json TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS customer_rates (customer_code TEXT, item TEXT, unit TEXT, default_rate REAL, last_rate REAL, updated_at TEXT DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(customer_code,item,unit))"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS rate_history (id INTEGER PRIMARY KEY AUTOINCREMENT, customer_code TEXT, item TEXT, unit TEXT, old_rate REAL, new_rate REAL, stored_as_default INTEGER, created_at TEXT DEFAULT CURRENT_TIMESTAMP)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS catalogue_items (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT UNIQUE, category TEXT, subcategory TEXT, unit TEXT, aliases TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS sender_codes (sender TEXT PRIMARY KEY, code TEXT UNIQUE, created_at TEXT DEFAULT CURRENT_TIMESTAMP)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS orders (id INTEGER PRIMARY KEY AUTOINCREMENT, customer_code TEXT, raw_text TEXT, lines_json TEXT, status TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP)")
  ]);
}
function authorised(request, env) {
  return env.DASHBOARD_KEY && request.headers.get("x-dashboard-key") === env.DASHBOARD_KEY;
}

const DASHBOARD = `<!doctype html><html><head><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Sangam Order Desk</title><style>
body{font-family:Arial;margin:0;color:#17365d;background:#eef3fa}header{background:#17365d;color:white;padding:16px 22px}header h1{margin:0;font-size:26px}header p{margin:4px 0 0;opacity:.85}
nav{display:flex;gap:8px;flex-wrap:wrap;background:white;padding:10px 22px;border-bottom:2px solid #b4c6e7;position:sticky;top:0;z-index:5}
nav button,.subtabs button{background:#dce9f7;color:#17365d;border:0;padding:10px 16px;border-radius:20px;cursor:pointer;font-weight:bold}
nav button.active,.subtabs button.active{background:#2e75b6;color:white}
main{max-width:1100px;margin:18px auto;padding:0 16px}.card{background:white;border-radius:14px;padding:18px;margin:14px 0;box-shadow:0 2px 8px #0001}
section{display:none}section.active{display:block}.scroll{max-height:55vh;overflow:auto}
textarea{width:100%;height:110px;box-sizing:border-box}table{border-collapse:collapse;width:100%}td,th{border:1px solid #b4c6e7;padding:7px;text-align:left}
input{padding:7px}.warn{background:#fff2cc}button.act{background:#2e75b6;color:white;border:0;padding:10px 15px;border-radius:8px;margin:5px;cursor:pointer}
.msg{white-space:pre-wrap;border-bottom:1px solid #dde6f2;padding:10px;cursor:pointer}.msg:hover{background:#f2f7fd}.badge{background:#17365d;color:white;border-radius:10px;padding:2px 8px;font-size:12px}
.subtabs{display:flex;gap:8px;margin:10px 0}
</style></head><body>
<header><h1>Sangam Order Desk</h1><p>WhatsApp orders to clean rows, rates and GST draft. Human confirms before sending.</p></header>
<nav>
<button id=nav-inbox class=active onclick="show('inbox')">Live Inbox</button>
<button id=nav-review onclick="show('review')">Order Review</button>
<button id=nav-catalogue onclick="show('catalogue')">Catalogue</button>
<button id=nav-orders onclick="show('orders')">Saved Orders</button>
</nav>
<main>
<div class=card><label>Dashboard key <input id=key type=password style="width:220px"></label><button class=act onclick="saveKey()">Unlock</button><span id=msg></span></div>

<section id=sec-inbox class=active><div class=card><h2>Live Inbox</h2>
<div class=subtabs><button id=tab-messages class=active onclick="inboxTab('messages')">Customer Messages</button><button id=tab-status onclick="inboxTab('status')">Delivery Status</button></div>
<button class=act onclick="loadInbox()">Refresh</button><button class=act onclick="combineSelected()">Combine ticked add-ons into one order</button>
<div id=inbox class=scroll>Unlock to load.</div></div></section>

<section id=sec-review><div class=card><h2>Order Review & Confirmation</h2>
<label>Customer code <input id=customer value=CUST-001></label>
<textarea id=raw placeholder="Click a customer message in Live Inbox, or paste an order here"></textarea><br>
<button class=act onclick="parseOrder()">Read order</button><button class=act onclick="saveOrder()">Save order</button>
<button class=act onclick="window.print()">Print bill draft</button><button class=act onclick="tallyXml()">Download Tally XML</button><button class=act onclick="sendConfirmation()">Send confirmation on WhatsApp</button><button class=act onclick="sendTemplate()">Send template (outside 24h)</button>
<div id=out></div></div></section>

<section id=sec-catalogue><div class=card><h2>Catalogue & Add New Item</h2>
<input id=newName placeholder="Item name" style="width:200px"> <input id=newCat placeholder="Category" style="width:150px">
<input id=newSub placeholder="Subcategory" style="width:150px"> <input id=newUnit placeholder="Unit" style="width:80px">
<input id=newAliases placeholder="Customer spellings, comma separated" style="width:260px">
<button class=act onclick="addItem()">Add item</button>
<p><input id=search placeholder="Search catalogue" oninput="loadItems()" style="width:260px"></p>
<div id=items class=scroll></div></div></section>

<section id=sec-orders><div class=card><h2>Saved Orders</h2><button class=act onclick="loadOrders()">Refresh</button><div id=orders class=scroll></div></div></section>
</main>
<script>
let lines=[],inboxRows=[],currentInboxTab='messages',selectedInboxId=null;
key.value=localStorage.getItem('sangamKey')||'';
function headers(){return{'Content-Type':'application/json','x-dashboard-key':key.value}}
function show(name){document.querySelectorAll('section').forEach(s=>s.classList.remove('active'));document.getElementById('sec-'+name).classList.add('active');document.querySelectorAll('nav button').forEach(b=>b.classList.remove('active'));document.getElementById('nav-'+name).classList.add('active')}
function ist(t){return new Date(t.replace(' ','T')+'Z').toLocaleString('en-IN',{timeZone:'Asia/Kolkata',day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'})+' IST'}
function saveKey(){localStorage.setItem('sangamKey',key.value);loadInbox();loadOrders();loadItems()}
async function loadInbox(){let r=await fetch('/api/inbox',{headers:headers()});if(!r.ok){msg.textContent=' Wrong key';return}msg.textContent=' Unlocked';inboxRows=await r.json();renderInbox()}
function inboxTab(t){currentInboxTab=t;document.getElementById('tab-messages').classList.toggle('active',t==='messages');document.getElementById('tab-status').classList.toggle('active',t==='status');renderInbox()}
function renderInbox(){let rows=inboxRows.filter(x=>currentInboxTab==='status'?x.kind==='status':x.kind!=='status');
inbox.innerHTML=rows.map(x=>'<div class=msg>'+(x.kind==='status'?'':'<label><input type=checkbox class=pick value="'+encodeURIComponent(x.body)+'"> add-on</label> ')+'<span onclick="useMsg(this)" data-body="'+encodeURIComponent(x.body)+'" data-id="'+x.id+'" data-code="'+(x.customer_code||'')+'"><b>'+ist(x.created_at)+'</b> <span class=badge>'+x.kind+'</span>'+(x.customer_code?' <b>'+x.customer_code+'</b> · number ending '+x.sender_last4:'')+'<br>'+x.body.replace(/</g,'&lt;')+'</span>'+(x.kind==='image'||x.kind==='document'?' <button class=act data-id="'+x.id+'" onclick="viewMedia(this)">View photo</button>':'')+(x.kind==='audio'||x.kind==='voice'?' <button class=act data-id="'+x.id+'" onclick="transcribe(this)">Transcribe voice</button>':'')+'</div>').join('')||'Nothing here yet'}
function useMsg(el){selectedInboxId=el.dataset.id;if(el.dataset.code)customer.value=el.dataset.code;raw.value=decodeURIComponent(el.dataset.body);show('review');parseOrder()}
function combineSelected(){let parts=[...document.querySelectorAll('.pick:checked')].map(x=>decodeURIComponent(x.value));if(!parts.length){alert('Tick at least one message');return}raw.value=parts.reverse().join(String.fromCharCode(10));show('review');parseOrder()}
async function parseOrder(){let r=await fetch('/api/parse',{method:'POST',headers:headers(),body:JSON.stringify({customer:customer.value,text:raw.value})});lines=await r.json();render()}
function render(){out.innerHTML='<table><tr><th>Customer wrote</th><th>Item</th><th>Qty</th><th>Unit</th><th>Previous rate</th><th>Billing rate</th><th>Status / question</th></tr>'+lines.map((l,i)=>'<tr class="'+(l.status.includes('Needs')?'warn':'')+'"><td>'+l.customer_text+'</td><td>'+l.item+'</td><td><input value="'+(l.qty??'')+'" onchange="lines['+i+'].qty=parseFloat(this.value);render()"></td><td>'+l.unit+'</td><td>'+(l.previous_rate??'')+'</td><td><input value="'+(l.rate??'')+'" onchange="rateChanged('+i+',this.value)"></td><td>'+l.status+'<br>'+(l.question||'')+'</td></tr>').join('')+'</table>'+billSummary()}
function billSummary(){let sub=lines.reduce((s,l)=>s+(parseFloat(l.qty)||0)*(parseFloat(l.rate)||0),0);let gst=parseFloat(document.getElementById('gstPct')?.value||18);let tax=sub*gst/100;return '<div class=card><h3>GST bill draft</h3><label>GST % <input id=gstPct type=number value='+gst+' onchange=render()></label><p>Subtotal Rs '+sub.toFixed(2)+'<br>CGST '+(gst/2)+'% Rs '+(tax/2).toFixed(2)+'<br>SGST '+(gst/2)+'% Rs '+(tax/2).toFixed(2)+'<br><b>Grand total Rs '+(sub+tax).toFixed(2)+'</b></p><p>Draft only - confirm GST rate per item in Tally.</p></div>'}
function rateChanged(i,v){let n=parseFloat(v),old=lines[i].previous_rate;lines[i].rate=n;lines[i].store_default=false;if(old!=null&&n!==old)lines[i].store_default=confirm('Price changed. Store this updated price as the default for this customer?');render()}
async function saveOrder(){let r=await fetch('/api/orders',{method:'POST',headers:headers(),body:JSON.stringify({customer:customer.value,text:raw.value,lines})});alert(await r.text());loadOrders()}
async function sendConfirmation(){if(!selectedInboxId){alert('Click the customer message in Live Inbox first');return}if(!lines.length){alert('Read the order first');return}let nl=String.fromCharCode(10);let summary='Namaste, Sangam Marketing Services received your order:'+nl+lines.map(l=>'- '+l.item+' x '+(l.qty??'?')+' '+l.unit).join(nl)+nl+'Please confirm this is correct.';if(!confirm('Send this exact WhatsApp message?'+nl+nl+summary))return;let r=await fetch('/api/reply',{method:'POST',headers:headers(),body:JSON.stringify({inbox_id:selectedInboxId,text:summary})});alert(await r.text());setTimeout(loadInbox,3000)}
async function sendTemplate(){if(!selectedInboxId){alert('Click the customer message first');return}let items=lines.map(l=>l.item+' x '+(l.qty??'?')+' '+l.unit).join(', ');if(!confirm('Send approved order_confirmation template with: '+items))return;let r=await fetch('/api/reply-template',{method:'POST',headers:headers(),body:JSON.stringify({inbox_id:selectedInboxId,template:'order_confirmation',params:['Customer',items]})});alert(await r.text());setTimeout(loadInbox,3000)}
async function addItem(){let r=await fetch('/api/items',{method:'POST',headers:headers(),body:JSON.stringify({name:newName.value,category:newCat.value,subcategory:newSub.value,unit:newUnit.value,aliases:newAliases.value})});alert(await r.text());loadItems()}
async function loadItems(){let r=await fetch('/api/items',{headers:headers()});if(!r.ok)return;let rows=await r.json();let q=(document.getElementById('search')?.value||'').toLowerCase();rows=rows.filter(x=>!q||(x.name+' '+x.category+' '+x.subcategory).toLowerCase().includes(q));items.innerHTML='<p><b>'+rows.length+' items</b></p>'+rows.map(x=>'<p>'+x.name+' · '+x.category+' / '+x.subcategory+' · '+x.unit+'</p>').join('')}
async function loadOrders(){let r=await fetch('/api/orders',{headers:headers()});if(!r.ok)return;let o=await r.json();let counts={};o.forEach(x=>counts[x.workflow_status||'New']=(counts[x.workflow_status||'New']||0)+1);
orders.innerHTML='<p><b>'+Object.entries(counts).map(([k,v])=>k+': '+v).join(' · ')+'</b></p>'+o.map(x=>{let lines=[];try{lines=JSON.parse(x.lines_json||'[]')}catch(e){}let total=lines.reduce((s,l)=>s+(parseFloat(l.qty)||0)*(parseFloat(l.rate)||0),0);
return '<div class=card><b>Order #'+x.id+'</b> · '+x.customer_code+' · '+ist(x.created_at)+(total?' · Rs '+total.toFixed(2):'')+'<br>'+lines.map(l=>l.item+' x '+(l.qty??'?')+' '+l.unit).join(', ')+'<br><label>Status <select data-id="'+x.id+'" data-field="workflow_status" onchange="setStatus(this)">'+['New','Needs confirmation','Confirmed','Packing','Billed','Delivered','Cancelled'].map(s=>'<option '+(s===(x.workflow_status||'New')?'selected':'')+'>'+s+'</option>').join('')+'</select></label> <label>Payment <select data-id="'+x.id+'" data-field="payment_status" onchange="setStatus(this)">'+['Unpaid','Part paid','Paid'].map(s=>'<option '+(s===(x.payment_status||'Unpaid')?'selected':'')+'>'+s+'</option>').join('')+'</select></label></div>'}).join('')||'No saved orders yet'}
async function viewMedia(el){let r=await fetch('/api/media/'+el.dataset.id,{headers:headers()});if(!r.ok){alert(await r.text());return}let b=await r.blob();window.open(URL.createObjectURL(b),'_blank')}
async function transcribe(el){el.textContent='Transcribing...';let r=await fetch('/api/transcribe',{method:'POST',headers:headers(),body:JSON.stringify({inbox_id:el.dataset.id})});let d=await r.json().catch(()=>({}));if(!r.ok){alert(d.error||'failed');el.textContent='Transcribe voice';return}raw.value=d.text;show('review');parseOrder()}
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
function tallyXml(){if(!lines.length){alert('Read the order first');return}let gst=parseFloat(document.getElementById('gstPct')?.value||18);let sub=lines.reduce((s,l)=>s+(parseFloat(l.qty)||0)*(parseFloat(l.rate)||0),0);let tax=sub*gst/100;let date=new Date().toISOString().slice(0,10).replace(/-/g,'');
let items=lines.map(l=>{let amt=(parseFloat(l.qty)||0)*(parseFloat(l.rate)||0);return '<ALLINVENTORYENTRIES.LIST><STOCKITEMNAME>'+esc(l.item)+'</STOCKITEMNAME><RATE>'+(l.rate||0)+'/'+esc(l.unit||'nos')+'</RATE><AMOUNT>'+amt.toFixed(2)+'</AMOUNT><ACTUALQTY>'+(l.qty||0)+' '+esc(l.unit||'nos')+'</ACTUALQTY><BILLEDQTY>'+(l.qty||0)+' '+esc(l.unit||'nos')+'</BILLEDQTY></ALLINVENTORYENTRIES.LIST>'}).join('');
let xml='<?xml version="1.0" encoding="UTF-8"?><ENVELOPE><HEADER><TALLYREQUEST>Import Data</TALLYREQUEST></HEADER><BODY><IMPORTDATA><REQUESTDESC><REPORTNAME>Vouchers</REPORTNAME></REQUESTDESC><REQUESTDATA><TALLYMESSAGE xmlns:UDF="TallyUDF"><VOUCHER VCHTYPE="Sales" ACTION="Create"><DATE>'+date+'</DATE><VOUCHERTYPENAME>Sales</VOUCHERTYPENAME><PARTYLEDGERNAME>'+esc(customer.value)+'</PARTYLEDGERNAME><PERSISTEDVIEW>Invoice Voucher View</PERSISTEDVIEW><ISINVOICE>Yes</ISINVOICE>'+items+'<LEDGERENTRIES.LIST><LEDGERNAME>'+esc(customer.value)+'</LEDGERNAME><ISDEEMEDPOSITIVE>Yes</ISDEEMEDPOSITIVE><AMOUNT>-'+(sub+tax).toFixed(2)+'</AMOUNT></LEDGERENTRIES.LIST><LEDGERENTRIES.LIST><LEDGERNAME>Sales</LEDGERNAME><ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE><AMOUNT>'+sub.toFixed(2)+'</AMOUNT></LEDGERENTRIES.LIST><LEDGERENTRIES.LIST><LEDGERNAME>CGST</LEDGERNAME><ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE><AMOUNT>'+(tax/2).toFixed(2)+'</AMOUNT></LEDGERENTRIES.LIST><LEDGERENTRIES.LIST><LEDGERNAME>SGST</LEDGERNAME><ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE><AMOUNT>'+(tax/2).toFixed(2)+'</AMOUNT></LEDGERENTRIES.LIST></VOUCHER></TALLYMESSAGE></REQUESTDATA></IMPORTDATA></BODY></ENVELOPE>';
let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([xml],{type:'text/xml'}));a.download='sangam-tally-'+customer.value+'.xml';a.click();alert('Tally XML downloaded. Import in Tally Prime test company first: Gateway > Import > Vouchers. Check party, stock items and GST ledgers match your Tally names.')}
async function setStatus(el){let body={};body[el.dataset.field]=el.value;await fetch('/api/orders/'+el.dataset.id,{method:'PATCH',headers:headers(),body:JSON.stringify(body)});loadOrders()}
if(key.value){loadInbox();loadOrders();loadItems()}
</script></body></html>`;


export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/health") return Response.json({ status: "ok", service: "Sangam Order Desk" });
    if (url.pathname === "/privacy") return new Response(`<!doctype html><title>Sangam Order Desk Privacy Policy</title><main style="font-family:Arial;max-width:760px;margin:40px auto;line-height:1.6"><h1>Sangam Order Desk Privacy Policy</h1><p>Effective 27 December 2026.</p><p>Sangam Marketing Services uses Sangam Order Desk to receive and process WhatsApp order messages sent to Sangam, including message content, sender phone number/profile details provided by WhatsApp, order details and billing/rate history needed to fulfil orders and payment follow-up.</p><p>Data is used only to process orders, clarify items, prepare bills, provide service and meet legal/accounting duties. Data is not sold. Access is limited to authorised Sangam personnel and service providers needed to operate messaging/hosting.</p><p>Data is retained while needed for orders, accounts and legal records, then deleted or anonymised where practical. Customers may contact Sangam Marketing Services on +91 93412 36418 to request access, correction or deletion subject to legal/accounting retention.</p></main>`, { headers: { "content-type": "text/html; charset=utf-8" } });
    if (url.pathname === "/" || url.pathname === "/dashboard") return new Response(DASHBOARD, { headers: { "content-type": "text/html; charset=utf-8" } });

    if (url.pathname.startsWith("/api/")) {
      if (!authorised(request, env)) return Response.json({ error: "unauthorised" }, { status: 401 });
      await ensureTables(env);
      if (url.pathname === "/api/inbox" && request.method === "GET") {
        const senders = await env.DB.prepare("SELECT DISTINCT json_extract(raw_json,'$.from') AS sender FROM inbox WHERE json_extract(raw_json,'$.from') IS NOT NULL").all();
        for (const r of senders.results || []) {
          const exists = await env.DB.prepare("SELECT code FROM sender_codes WHERE sender=?").bind(r.sender).first();
          if (!exists) { const c = await env.DB.prepare("SELECT COUNT(*) AS n FROM sender_codes").first(); await env.DB.prepare("INSERT OR IGNORE INTO sender_codes(sender,code) VALUES(?,?)").bind(r.sender, "CUST-" + String((c?.n || 0) + 1).padStart(3, "0")).run(); }
        }
        const { results } = await env.DB.prepare("SELECT inbox.id,inbox.kind,inbox.body,inbox.created_at,substr(json_extract(inbox.raw_json,'$.from'),-4) AS sender_last4,sender_codes.code AS customer_code FROM inbox LEFT JOIN sender_codes ON sender_codes.sender=json_extract(inbox.raw_json,'$.from') ORDER BY inbox.id DESC LIMIT 50").all();
        return Response.json(results);
      }
      if (url.pathname === "/api/parse" && request.method === "POST") {
        const data = await request.json();
        const lines = parseOrder(data.text || "");
        const custom = await env.DB.prepare("SELECT name,aliases FROM catalogue_items").all();
        for (const l of lines) if (l.item === "Unmatched item") {
          let hit = (custom.results || []).find(c => [c.name, ...(c.aliases || "").split(",")].some(a => a.trim() && l.customer_text.toLowerCase().includes(a.trim().toLowerCase())));
          if (!hit) { const words = l.customer_text.toLowerCase().replace(/[^a-z ]/g, " ").split(/\s+/).filter(w => w.length > 2 && !["pkt","box","case","nos","please","send","add"].includes(w)); let best = 0; for (const c of custom.results || []) { const score = words.filter(w => c.name.toLowerCase().includes(w.replace(/s$/, ""))).length; if (score > best) { best = score; hit = c; } } if (!best) hit = null; }
          if (hit) { l.item = hit.name; l.question = "Matched from catalogue - confirm exact variant"; }
        }
        for (const l of lines) {
          const row = await env.DB.prepare("SELECT default_rate FROM customer_rates WHERE customer_code=? AND item=? AND unit=?").bind(data.customer || "", l.item, l.unit).first();
          l.previous_rate = row ? row.default_rate : null; l.rate = l.previous_rate;
        }
        return Response.json(lines);
      }
      if (url.pathname === "/api/reply" && request.method === "POST") {
        const data = await request.json();
        if (!env.WHATSAPP_TOKEN || !env.WHATSAPP_PHONE_ID) return Response.json({ error: "WhatsApp sending not configured yet" }, { status: 503 });
        const row = await env.DB.prepare("SELECT json_extract(raw_json,'$.from') AS sender FROM inbox WHERE id=?").bind(data.inbox_id).first();
        if (!row || !row.sender) return Response.json({ error: "Sender not found for this message" }, { status: 404 });
        const res = await fetch(`https://graph.facebook.com/v21.0/${env.WHATSAPP_PHONE_ID}/messages`, { method: "POST", headers: { "Authorization": `Bearer ${env.WHATSAPP_TOKEN}`, "Content-Type": "application/json" }, body: JSON.stringify({ messaging_product: "whatsapp", to: row.sender, type: "text", text: { body: String(data.text || "").slice(0, 4000) } }) });
        const out = await res.json().catch(() => ({}));
        if (!res.ok) return Response.json({ error: "Meta rejected send", detail: out.error?.message || res.status }, { status: 502 });
        return Response.json({ sent: true, message_id: out.messages?.[0]?.id || null });
      }
      if (url.pathname === "/api/reply-template" && request.method === "POST") {
        const data = await request.json();
        if (!env.WHATSAPP_TOKEN || !env.WHATSAPP_PHONE_ID) return Response.json({ error: "WhatsApp sending not configured yet" }, { status: 503 });
        const row = await env.DB.prepare("SELECT json_extract(raw_json,'$.from') AS sender FROM inbox WHERE id=?").bind(data.inbox_id).first();
        if (!row || !row.sender) return Response.json({ error: "Sender not found" }, { status: 404 });
        const params = (data.params || []).map(v => ({ type: "text", text: String(v).slice(0, 500) }));
        const res = await fetch(`https://graph.facebook.com/v21.0/${env.WHATSAPP_PHONE_ID}/messages`, { method: "POST", headers: { "Authorization": `Bearer ${env.WHATSAPP_TOKEN}`, "Content-Type": "application/json" }, body: JSON.stringify({ messaging_product: "whatsapp", to: row.sender, type: "template", template: { name: data.template || "order_confirmation", language: { code: "en" }, components: [{ type: "body", parameters: params }] } }) });
        const out = await res.json().catch(() => ({}));
        if (!res.ok) return Response.json({ error: "Meta rejected template send", detail: out.error?.message || res.status }, { status: 502 });
        return Response.json({ sent: true, template: data.template || "order_confirmation" });
      }
      if (url.pathname === "/api/orders" && request.method === "GET") {
        for (const col of ["workflow_status TEXT DEFAULT 'New'","payment_status TEXT DEFAULT 'Unpaid'","updated_at TEXT"]) { try { await env.DB.prepare(`ALTER TABLE orders ADD COLUMN ${col}`).run(); } catch(e) {} }
        const { results } = await env.DB.prepare("SELECT id,customer_code,status,created_at,workflow_status,payment_status,updated_at,lines_json FROM orders ORDER BY id DESC LIMIT 50").all();
        return Response.json(results);
      }
      if (url.pathname === "/api/orders" && request.method === "POST") {
        const data = await request.json();
        const status = data.lines.some(l => String(l.status).includes("Needs")) ? "Needs confirmation" : "Ready to review";
        const inserted = await env.DB.prepare("INSERT INTO orders(customer_code,raw_text,lines_json,status) VALUES(?,?,?,?)").bind(data.customer, data.text || "", JSON.stringify(data.lines), status).run();
        for (const l of data.lines) {
          if (l.rate === null || l.rate === undefined || l.rate === "") continue;
          const old = l.previous_rate, store = !!l.store_default;
          if (old !== null && old !== undefined && Number(l.rate) !== Number(old))
            await env.DB.prepare("INSERT INTO rate_history(customer_code,item,unit,old_rate,new_rate,stored_as_default) VALUES(?,?,?,?,?,?)").bind(data.customer, l.item, l.unit, old, l.rate, store ? 1 : 0).run();
          if (old === null || old === undefined || store)
            await env.DB.prepare("INSERT INTO customer_rates(customer_code,item,unit,default_rate,last_rate) VALUES(?,?,?,?,?) ON CONFLICT(customer_code,item,unit) DO UPDATE SET default_rate=excluded.default_rate,last_rate=excluded.last_rate,updated_at=CURRENT_TIMESTAMP").bind(data.customer, l.item, l.unit, l.rate, l.rate).run();
          else
            await env.DB.prepare("UPDATE customer_rates SET last_rate=?,updated_at=CURRENT_TIMESTAMP WHERE customer_code=? AND item=? AND unit=?").bind(l.rate, data.customer, l.item, l.unit).run();
        }
        return Response.json({ saved_order_id: inserted.meta.last_row_id, status });
      }
      if (url.pathname.startsWith("/api/orders/") && request.method === "PATCH") {
        const id = url.pathname.split("/").pop(); const data = await request.json();
        const wf = ["New","Needs confirmation","Confirmed","Packing","Billed","Delivered","Cancelled"];
        const pay = ["Unpaid","Part paid","Paid"];
        if (data.workflow_status && !wf.includes(data.workflow_status)) return Response.json({error:"bad workflow status"},{status:400});
        if (data.payment_status && !pay.includes(data.payment_status)) return Response.json({error:"bad payment status"},{status:400});
        await env.DB.prepare("UPDATE orders SET workflow_status=COALESCE(?,workflow_status), payment_status=COALESCE(?,payment_status), updated_at=CURRENT_TIMESTAMP WHERE id=?").bind(data.workflow_status||null,data.payment_status||null,id).run();
        return Response.json({updated:true,id});
      }
      if ((url.pathname.startsWith("/api/media/") || url.pathname === "/api/transcribe") && request.method !== "OPTIONS") {
        if (!env.WHATSAPP_TOKEN) return Response.json({error:"token missing"},{status:503});
        let inboxId = url.pathname.startsWith("/api/media/") ? url.pathname.split("/").pop() : (await request.json()).inbox_id;
        const row = await env.DB.prepare("SELECT raw_json,kind FROM inbox WHERE id=?").bind(inboxId).first();
        if (!row) return Response.json({error:"message not found"},{status:404});
        const msg = JSON.parse(row.raw_json || "{}");
        const media = msg.image || msg.audio || msg.voice || msg.document || msg.video || {};
        if (!media.id) return Response.json({error:"no media in this message"},{status:404});
        const metaRes = await fetch(`https://graph.facebook.com/v21.0/${media.id}`, {headers:{Authorization:`Bearer ${env.WHATSAPP_TOKEN}`}});
        const meta = await metaRes.json().catch(()=>({}));
        if (!metaRes.ok || !meta.url) return Response.json({error:"Meta media lookup failed",detail:meta.error?.message||metaRes.status},{status:502});
        const fileRes = await fetch(meta.url, {headers:{Authorization:`Bearer ${env.WHATSAPP_TOKEN}`}});
        if (!fileRes.ok) return Response.json({error:"media download failed"},{status:502});
        if (url.pathname === "/api/transcribe") {
          if (!env.AI) return Response.json({error:"AI transcription not enabled yet"},{status:503});
          const buf = await fileRes.arrayBuffer();
          let out;
          try { let bin=""; const bytes=new Uint8Array(buf); for (let i=0;i<bytes.length;i+=8192) bin += String.fromCharCode(...bytes.subarray(i,i+8192)); out = await env.AI.run("@cf/openai/whisper-large-v3-turbo", {audio: btoa(bin)}); }
          catch(e) { out = await env.AI.run("@cf/openai/whisper", {audio:[...new Uint8Array(buf)]}); }
          return Response.json({text: out.text || ""});
        }
        return new Response(fileRes.body, {headers:{"Content-Type": meta.mime_type || fileRes.headers.get("content-type") || "application/octet-stream"}});
      }
      if (url.pathname === "/api/items" && request.method === "GET") {
        const { results } = await env.DB.prepare("SELECT name,category,subcategory,unit,aliases FROM catalogue_items ORDER BY name").all();
        return Response.json(results);
      }
      if (url.pathname === "/api/items" && request.method === "POST") {
        const d = await request.json();
        if (!d.name) return Response.json({ error: "name required" }, { status: 400 });
        await env.DB.prepare("INSERT INTO catalogue_items(name,category,subcategory,unit,aliases) VALUES(?,?,?,?,?) ON CONFLICT(name) DO UPDATE SET category=excluded.category,subcategory=excluded.subcategory,unit=excluded.unit,aliases=excluded.aliases")
          .bind(d.name, d.category || "", d.subcategory || "", d.unit || "", d.aliases || "").run();
        return Response.json({ saved: d.name });
      }
      return Response.json({ error: "not found" }, { status: 404 });
    }

    if (url.pathname !== "/webhooks/whatsapp") return new Response("Not found", { status: 404 });
    if (request.method === "GET") {
      const mode = url.searchParams.get("hub.mode"), token = url.searchParams.get("hub.verify_token"), challenge = url.searchParams.get("hub.challenge") || "";
      if (mode === "subscribe" && env.WHATSAPP_VERIFY_TOKEN && token === env.WHATSAPP_VERIFY_TOKEN)
        return new Response(challenge, { headers: { "content-type": "text/plain" } });
      return new Response("Forbidden", { status: 403 });
    }
    if (request.method === "POST") {
      const payload = await request.json().catch(() => ({}));
      await ensureTables(env);
      let received = 0;
      for (const entry of payload.entry || []) for (const change of entry.changes || [])
        for (const message of [...(change.value?.messages || []), ...(change.value?.message_echoes || [])]) {
          const media = message.image || message.audio || message.voice || message.document || message.video || {};
          const caption = media.caption || "";
          const body = message.text?.body || (caption ? `[${message.type} with caption] ${caption}` : `[${message.type || "message"} received - human check${media.id ? " - media id stored" : ""}]`);
          const result = await env.DB.prepare("INSERT OR IGNORE INTO inbox (message_id, kind, body, raw_json) VALUES (?, ?, ?, ?)")
            .bind(message.id || crypto.randomUUID(), message.type || "", body, JSON.stringify(message)).run();
          if (result.meta.changes) received++;
        }
      for (const entry of payload.entry || []) for (const change of entry.changes || [])
        for (const st of change.value?.statuses || []) {
          const err = st.errors?.[0]?.title || st.errors?.[0]?.message || "";
          await env.DB.prepare("INSERT OR IGNORE INTO inbox (message_id, kind, body, raw_json) VALUES (?, ?, ?, ?)")
            .bind((st.id || crypto.randomUUID()) + ":" + st.status, "status", `[delivery ${st.status}${err ? " - " + err : ""}]`, JSON.stringify(st)).run();
        }
      return Response.json({ received });
    }
    return new Response("Method not allowed", { status: 405 });
  }
};
