const ALIASES = [
  [/chettiar\s*tissue/i, "Chettiar Tissue Roll", ""],
  [/c\s*fold\s*tissue\s*chettiar|chettiar.*c\s*fold/i, "C Fold Tissue Chettiars", ""],
  [/mo[bp]\s*refill|dry\s*mop\s*refill/i, "Mop Refill", ""],
  [/toilet\s*tissue/i, "Toilet Tissue Roll", ""],
  [/tissue\s*roll/i, "Tissue Roll (confirm which)", "Which tissue roll? Chettiar Tissue Roll / Toilet Tissue Roll / Origami Toilet Roll / Kimberley Toilet Roll / other exact variant"],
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
  [/taj\s*mahal.*tea|tea.*taj\s*mahal/i, "TEADIPS BAG TAJMAHAL 100PKT", "Confirm tea bag pack count"],
  [/elaichi|flachi|cardamom/i, "ELAICHI", "Confirm elaichi (handwriting may read FLACHI) and packet weight"],
  [/pickle/i, "PICKLE", "Confirm pickle type and packet weight"],
  [/ketchup/i, "KISSAN KETCHUP", "Confirm ketchup brand and pack size"],
  [/harpic/i, "Harpic Power", "Confirm Harpic type and size"],
  [/paper\s*plates?/i, "Paper Plate", "Confirm size/pack"],
  [/paper\s*glass/i, "Paper Cup - water", "Confirm paper glass capacity (ml) and pack"],
  [/garbage\s*covers?/i, "Garbage Cover Medium", "Confirm garbage cover size"],
  [/phenyl|phenoyl/i, "Phenoyl 1 Ltr", "Confirm phenyl size/type"],
  [/check\s*cloth/i, "Check Cloth", ""],
  [/floor\s*cleaner/i, "Floor Cleaner", "Confirm brand and size"],
  [/glass\s*cleaner/i, "Glass Cleaner 5 Ltr", "Confirm size"],
  [/toilet\s*cleaner/i, "Harpic Power", "Confirm brand and size"],
  [/hand\s*wash|handwash/i, "HAND WASH REFIL", "Confirm brand and size"],
  [/room\s*freshner|room\s*freshener/i, "Room Freshner", "Confirm brand/fragrance and refill type"],
  [/sugar/i, "Sugar", "Confirm packet weight"],
  [/wooden\s*spoon/i, "Wooden Spoon", "Confirm pack count"],
  [/voucher\s*file/i, "Voucher File", "Confirm exact file; photo orders need human check"],
  [/lemon\s*squeezer/i, "Lemon Squeezer", ""],
  [/water\s*cup/i, "Paper Cup - water", "Confirm size/pack"],
  [/tea\s*cup/i, "Paper Cup - tea", "Confirm size/pack"],
  [/red\s*pen/i, "Red Pen", "Confirm brand/model"],
  [/both\s*cloth/i, "Two cleaning cloth types (from photo)", "Which two cloth types?"],
  [/stapler/i, "Stapler", "Confirm stapler type/size"],
  [/notebook|register|long book/i, "Notebook / Register", "Confirm pages and ruling"],
  [/vim\s*gel|vim\b/i, "Vim Gel", "Confirm Vim size/type"],
  [/godrej\s*aer|aer\s*(spray|refill)|room\s*spray/i, "Godrej Aer", "Confirm fragrance and spray/refill type"],
  [/washroom\s*tissue|toilet\s*tissue/i, "Toilet Tissue Roll", "Confirm washroom tissue type/pack"],
  [/copier|paper/i, "Copier Paper", "Confirm brand, size, GSM"],
  [/water\s*bottles?/i, "Packaged Drinking Water", "Confirm brand and bottle size"]
];
const UNIT_RE = /(\d+(?:\.\d+)?)\s*(?:x\s*)?(case|cases|box|boxes|pckt|pckts|pkt|pkts|packet|packets|pack|packs|nos|no|pieces|piece|pcs|bundle|bundles|bottle|bottles|can|cans|roll|rolls|ream|reams|kg|litre|litres|liter|liters|ltr|ltrs|spray|sprays|dozen|set|sets|pair|pairs)\b/i;


function isHeaderLine(line) {
  const t = String(line || "").trim().toLowerCase().replace(/[|]/g, " ").replace(/\s+/g, " ");
  if (!t) return true;
  // Table column headers / letterhead titles are never order rows, even if a
  // fuzzy catalogue match (e.g. White Chalk) can be found for a header word.
  if (/^(s\.?\s?no|sl\.?\s?no|sr\.?\s?no|serial( no)?|#)\b/.test(t) && /\b(item|particulars|description|product|qty|quantity|unit|rate|amount)\b/.test(t)) return true;
  if (/\b(particulars|item name|description of goods)\b/.test(t) && /\b(qty|quantity|unit|rate|amount|nos)\b/.test(t) && !/\d+\s*(kg|pkt|nos|box|case|litre|ltr|spray)/.test(t)) return true;
  if (/^(item|items|particulars|description|product|qty|quantity|unit|rate|amount)(\s+(item|items|particulars|description|product|qty|quantity|unit|rate|amount|name|no|number))*$/.test(t)) return true;
  if (/^(purchase order|order list|order form|indent|requisition|quotation|estimate|proforma invoice|tax invoice|delivery challan)\b/.test(t) && !/\d+\s*(kg|pkt|nos|box|case|litre|ltr|spray)/.test(t)) return true;
  // Model meta-lines ("Rows Count: 25", "Total rows 16", "16 items listed")
  // are transcription commentary, never order rows (2027-01-01 spurious row).
  if (/^(rows?|items?|lines?|entries|serials?)\s*(count|total|listed|found)?\s*[:\-]?\s*\d+\s*$/.test(t)) return true;
  if (/^(total|count of|number of)\s+(rows?|items?|lines?|entries)\b/.test(t)) return true;
  if (/^\d+\s+(rows?|items?|lines?|entries)\s+(listed|found|in total|total)?\s*$/.test(t)) return true;
  return false;
}
function isProseLine(line) {
  const t = String(line || "").trim();
  // Model verification/count commentary is never an order row, even when
  // numbered ("Highest Serial Number: 16", "Rows: 16", "Verification: ...",
  // "Serial sequence 1-16, no gaps", "Row count matches ...").
  const bare = t.replace(/^\d{1,3}\s*[.)]\s+/, "");
  if (/^(highest|last|final|maximum|max)?\s*serial(\s+(number|no\.?|sequence))?\b/i.test(bare)) return true;
  if (/^(rows?|items?|lines?|entries|serials?)\s*[:\-]\s*\d/i.test(bare)) return true;
  if (/^(verification|verified|checking|check|count|counting|total count|row count|item count|line count)\b\s*[:\-]/i.test(bare)) return true;
  if (/\b(row|item|line|serial)\s+count\s+(matches|is|equals|=)/i.test(bare)) return true;
  if (/\b(serial\s+sequence|sequence\s+(is\s+)?(complete|continuous)|no\s+(gaps|missing\s+(rows?|serials?|items?))|missing\s+serials?|all\s+(rows?|items?|serials?)\s+(are\s+)?(present|accounted|included))\b/i.test(bare)) return true;
  if (/^(i\s+(counted|see|found|verified)|the\s+(highest|total|row\s+count)|there\s+are\s+\d+\s+(rows?|items?|lines?))\b/i.test(bare)) return true;
  if (/^(note|notes|summary|remarks?|overall|in summary)\b\s*[:\-]?/i.test(t)) return true;
  if (/\b(includes various|quantities range|various cleaning|cleaning supplies|range from|the (list|order|image|photo) (shows|contains|includes)|this (list|order|image|photo) (shows|contains|includes)|total of \d+ items)\b/i.test(t)) return true;
  // Long sentence with a summary verb and no quantity/unit is prose, never a row.
  if (t.split(/\s+/).length > 9 && /\b(includes|contains|shows|various|overall|supplies)\b/i.test(t) && !UNIT_RE.test(t)) return true;
  return false;
}
function cleanOrderText(text, keepSerial = false) {
  const raw = String(text || "")
    .replace(/^\s*\[image order\]\s*/i, "")
    .replace(/\[(?:image|document|audio|voice|video|message)(?: with caption)?\s*(?:received)?\s*[-—]\s*(?:human check|image reading failed, check photo)(?:\s*-\s*media id stored)?\]\s*/gi, "")
    .replace(/\[image with caption[^\]]*\]\s*/gi, "");
  // OCR artefacts must never become order rows: headings (Details:/Note:/
  // Summary:), markdown, standalone line numbers, prose summary sentences
  // and standalone [unclear] lines are dropped; a "Quantity: 5 pkt" line
  // merges into the previous item line; leading numbering is stripped.
  const out = [];
  for (let line of raw.split(/\r?\n/)) {
    line = line.replace(/\*\*/g, "").replace(/^\s*#{1,6}\s*/, "").trim();
    if (!line) continue;
    const qtyOnly = line.match(/^(?:quantity|qty)\s*[:\-]?\s*(.+)$/i);
    if (qtyOnly) {
      if (out.length) out[out.length - 1] = (out[out.length - 1] + " " + qtyOnly[1].trim()).trim();
      continue; // quantity-only line is never its own row
    }
    // Wrapped quantity/unit on its own line ("Paper glass" / "2 pkt", or
    // "Paper glass 2" / "pkt") merges into the previous item, never a row.
    if (/^\d+(?:\.\d+)?\s*(case|cases|box|boxes|pckt|pckts|pkt|pkts|packet|packets|pack|packs|nos|no|pieces|piece|pcs|bundle|bundles|bottle|bottles|can|cans|roll|rolls|ream|reams|kg|litre|litres|liter|liters|ltr|ltrs|spray|sprays|dozen|set|sets|pair|pairs)\.?$/i.test(line)
        || /^(case|box|pkt|packet|pack|nos|bundle|bottle|can|roll|ream|kg|litre|ltr|spray|dozen|set|pair)\.?$/i.test(line)) {
      if (out.length && !/\d+\s*(case|box|pkt|packet|pack|nos|bundle|bottle|can|roll|ream|kg|litre|ltr|spray|dozen|set|pair)\.?$/i.test(out[out.length - 1]))
        out[out.length - 1] = (out[out.length - 1] + " " + line).trim();
      continue;
    }
    if (isHeaderLine(line)) continue;
    const details = line.match(/^details?\s*:\s*(.*)$/i);
    if (details) { line = details[1].trim(); if (!line) continue; }
    if (isProseLine(line)) continue;
    if (/^(corrected\s+)?(transcription|transcript|order lines|order list|items|draft transcription|verified transcription)\s*:?$/i.test(line)) continue;
    if (/^\d{1,3}\s*[.)\]:-]?$/.test(line)) continue;
    if (/^\[?unclear\]?$/i.test(line)) continue;
    const serial = line.match(/^(\d{1,3})\s*[.)]\s+(.+)$/);
    if (serial) line = keepSerial ? serial[1] + ". " + serial[2].trim() : serial[2].trim();
    line = line.replace(/^[-•*]\s+/, "").trim();
    if (isHeaderLine(line.replace(/^\d{1,3}\.\s+/, ""))) continue;
    // Inline label: "Sugar - Quantity: 5 kg" -> "Sugar 5 kg"
    line = line.replace(/\s*[-–—:]?\s*\b(?:quantity|qty)\s*[:\-]\s*(?=\d)/i, " ").replace(/\s+/g, " ").trim();
    if (!line || /^\[?unclear\]?$/i.test(line) || isProseLine(line)) continue;
    out.push(line);
  }
  return out.join("\n").trim();
}
function isOcrArtefact(x) {
  const t = String(x || "").replace(/\*\*/g, "").trim();
  return !t || isHeaderLine(t) || isProseLine(t) || /^(details?|quantity|qty)\s*:/i.test(t) || /^(corrected\s+)?(transcription|transcript|order lines|order list|items)\s*:?$/i.test(t)
    || /^\d{1,3}\s*[.)\]:-]?$/.test(t) || /^\[?unclear\]?$/i.test(t);
}
// Category guardrails: a fuzzy/AI match from the wrong category is worse
// than unmatched. Reject it to Needs-confirmation instead of wrong item.
function applyCategoryGuard(lines) {
  const rules = [
    [/elaichi|cardamom|spice/i, /marker|pen|pencil|file|folder|tissue|aer|fresh/i, "spice/pantry"],
    [/vim|dishwash|detergent/i, /aer|fresh|marker|file|folder|tissue/i, "cleaning"],
    [/tissue|napkin/i, /file|folder|marker|pen\b/i, "tissue"],
    [/paper\s*(glass|cup|plate)/i, /garbage|marker|file|folder/i, "paper cup/plate"],
    [/phenyl|harpic|soap|hand\s*wash|handwash|cleaner/i, /aer|fresh|marker|file|folder/i, "cleaning"],
  ];
  for (const l of lines || []) {
    const t = String(l.customer_text || ""), item = String(l.item || "");
    if (!t || !item || item === "Unmatched item") continue;
    let bad = null;
    for (const [cust, itemBad, cat] of rules) if (cust.test(t) && itemBad.test(item)) { bad = cat; break; }
    if (!bad && /garbage/i.test(item) && !/garbage/i.test(t)) bad = "garbage cover";
    if (!bad && /marker/i.test(item) && !/marker|marketer/i.test(t)) bad = "marker";
    if (!bad && /\b(files?|folders?)\b/i.test(item) && !/file|folder/i.test(t)) bad = "file/folder";
    if (!bad && /\baer\b|freshner|freshener/i.test(item) && !/aer|spray|fresh/i.test(t)) bad = "freshener";
    if (bad) {
      l.item = "Unmatched item"; l.subcategory = "";
      l.status = "Needs confirmation";
      l.question = "Which Sangam product is this? (wrong-category match rejected)";
    }
  }
  return lines;
}
function normLine(x){return String(x||"").toLowerCase().replace(/[^a-z0-9 ]/g," ").replace(/\s+/g," ").trim()}
function dedupeKey(x){return normLine(x).split(" ").map(w=>w.length>3&&w.endsWith("s")&&!w.endsWith("ss")?w.slice(0,-1):w).join(" ")}
// Same item+qty+unit+subcategory across OCR/AI passes is one row, photo order kept.
function dedupeLines(lines) {
  const seen = new Set(); const out = [];
  for (const l of lines || []) {
    const key = [normLine(l.customer_text), normLine(l.item), l.qty == null ? "" : Number(l.qty), String(l.unit || "").toLowerCase(), normLine(l.subcategory)].join("|");
    if (seen.has(key)) continue;
    seen.add(key); out.push(l);
  }
  return out;
}
function serialOf(line) { const m = String(line || "").match(/^\s*(\d{1,3})\s*[.)]\s+/); return m ? Number(m[1]) : null; }
function missingSerials(text) {
  const nums = [...new Set(String(text || "").split(/\n+/).map(serialOf).filter(n => n != null))].sort((a, b) => a - b);
  if (nums.length < 3) return [];
  const have = new Set(nums), out = [];
  for (let i = nums[0]; i <= nums[nums.length - 1]; i++) if (!have.has(i)) out.push(i);
  return out;
}
// Union of two transcriptions: verify pass may correct/add, never shrink.
// Serial-numbered lines key by serial (later text wins); others dedupe.
function unionTranscriptions(a, b) {
  const bySerial = new Map(), rest = [], seen = new Set();
  for (const src of [a, b]) for (const raw of cleanOrderText(src, true).split(/\n+/)) {
    const line = raw.trim(); if (!line) continue;
    const n = serialOf(line);
    if (n != null) bySerial.set(n, line);
    else { const k = dedupeKey(line); if (!seen.has(k)) { seen.add(k); rest.push(line); } }
  }
  const serialLines = [...bySerial.entries()].sort((x, y) => x[0] - y[0]).map(x => x[1]);
  // Unserialled lines that duplicate a serial line's content are dropped.
  const serialKeys = new Set(serialLines.map(l => dedupeKey(l.replace(/^\d{1,3}\.\s+/, ""))));
  return [...serialLines, ...rest.filter(l => !serialKeys.has(dedupeKey(l)))].join("\n");
}
function combineCaptionOcr(caption, ocr) {
  const lines=[]; const seen=new Set();
  for(const part of [ocr, caption]) for(const raw of cleanOrderText(part, part === ocr).split(/\n+/)) {
    const line=raw.trim(); if(!line) continue;
    const key=dedupeKey(line.replace(/^\d{1,3}\.\s+/, "")); if(seen.has(key)) continue; seen.add(key); lines.push(line);
  }
  return lines.join("\n");
}
// Re-read REPLACES the stored reading for that message. Old parse/existing
// text is never appended (that produced duplicate rows 37-54); only the
// photo caption lines not already in the photo are kept, deduped.
function mergeExistingWithOcr(existing, ocrText) {
  return cleanOrderText(ocrText);
}
function splitOrderText(text) {
  let t = cleanOrderText(text);
  const nums = {one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,fifteen:15,twenty:20,thirty:30,forty:40,fifty:50,hundred:100};
  t = t.replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|hundred)\b/gi, m => nums[m.toLowerCase()]);
  t = t.replace(/\b(please|kindly|send|add|also|need|want|order|namaste|hello|hi)\b/gi, " ");
  // split on commas, 'and', 'then', full stops
  let parts = t.split(/[,;\n.]+|\band\b|\bthen\b/i).map(s=>s.trim()).filter(Boolean);
  // further split a part containing two quantity+unit groups
  const out = [];
  for (const part of parts) {
    const hits = [...part.matchAll(/(\d+(?:\.\d+)?)\s*(case|cases|box|boxes|pckt|pckts|pkt|pkts|packet|packets|pack|packs|nos|bundle|bundles|bottle|bottles|can|cans|roll|rolls|ream|reams|kg|litre|litres|ltr|spray|sprays|dozen)\b/gi)];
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
  return out.filter(x => x && !isOcrArtefact(x));
}


function extractSpecs(raw) {
  const low = raw.toLowerCase(); const specs = [];
  const brand = low.match(/\b(chettiar|jk|tnpl|century|bilt|paperkraft|kangaro|doms|camlin|classmate|natraj|apsara|reynolds|cello|parker|uniball|pilot|faber[ -]?castell|staedtler|kokuyo|leitz| deli|maped)\b/i);
  if (brand) specs.push(brand[1].toUpperCase() === "JK" || brand[1].toUpperCase() === "TNPL" ? brand[1].toUpperCase() : brand[1][0].toUpperCase() + brand[1].slice(1));
  const size = low.match(/\b(a3|a4|a5|legal|foolscap|b5)\b/i); if (size) specs.push(size[1].toUpperCase());
  const gsm = low.match(/(\d{2,3})\s*gsm/i); if (gsm) specs.push(gsm[1] + " GSM");
  const pages = low.match(/(\d+)\s*(pages|page|leaves|sheets)\b/i); if (pages && !/copier|paper/.test(low)) specs.push(pages[1] + " pages");
  const ml = low.match(/(\d+)\s*ml\b/i); if (ml) specs.push(ml[1] + " ml");
  const model = low.match(/\b(no\.?\s*10|24\/6|26\/6|hd[- ]?\d+|big|small|medium|mini|jumbo|heavy duty)\b/i); if (model) specs.push(model[1]);
  const colour = low.match(/\b(red|black|blue|green|yellow|white|pink|orange|purple|brown|grey|gray)\b/i); if (colour && !/white\s*bord|whiteboard/.test(low)) specs.push(colour[1]);
  const ruled = low.match(/\b(ruled|unruled|single line|double line|four line|square|long notebook|spiral|hard ?bound|soft ?bound)\b/i); if (ruled) specs.push(ruled[1]);
  return [...new Set(specs)].join(" · ");
}

// Quantity integrity: the LAST qty+unit in the customer's own line is the
// order quantity (specs like 250 ml / 100 pkt pack / 4 in 1 come first).
// AI-returned qty must never invent or swap quantities across rows.
const UNIT_NORM = { cases:"case", boxes:"box", pckt:"pkt", pckts:"pkt", pkts:"pkt", packets:"pkt", packet:"pkt", pack:"pkt", packs:"pkt", bundles:"bundle", bottles:"bottle", cans:"can", rolls:"roll", reams:"ream", litres:"litre", liter:"litre", liters:"litre", ltr:"litre", ltrs:"litre", sprays:"spray", sets:"set", pairs:"pair", no:"nos", pieces:"nos", piece:"nos", pcs:"nos" };
function extractQtyUnit(seg) {
  const hits = [...String(seg || "").matchAll(new RegExp(UNIT_RE.source, "gi"))];
  if (!hits.length) return null;
  const m = hits[hits.length - 1];
  return { qty: Number(m[1]), unit: UNIT_NORM[m[2].toLowerCase()] || m[2].toLowerCase() };
}
function parseOrder(text) { text = cleanOrderText(text); if(!text) return [];
  const lines = [];
  for (const raw0 of splitOrderText(text)) {
    const raw = raw0.trim().replace(/^[-•\s]+/, "");
    if (!raw || isOcrArtefact(raw) || /^(a\s+)?new( order)?$/i.test(raw) || /^order$/i.test(raw) || /^test order/i.test(raw) || /^hi+\.?$/i.test(raw) || /^(company name|branch|name|my name)\s*:/i.test(raw)) continue;
    const low = raw.toLowerCase();
    const colours = [...low.matchAll(/(red|black|blue|green)\s*=\s*(\d+(?:\.\d+)?)/g)];
    if (colours.length && /marker|marketer/.test(low)) {
      for (const [, colour, qty] of colours) lines.push({ customer_text: raw, item: `Whiteboard Marker`, subcategory: colour, qty: Number(qty), unit: "nos", status: "Needs confirmation", question: "Confirm brand" });
      continue;
    }
    const qu = extractQtyUnit(raw);
    const bare = qu ? null : raw.match(/(?:add|send)\s+(\d+(?:\.\d+)?)\b/i);
    const qty = qu ? qu.qty : (bare ? Number(bare[1]) : null);
    let unit = qu ? qu.unit : (bare ? "nos" : "");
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
    lines.push({ customer_text: raw, item, subcategory: item === 'Chettiar Tissue Roll' ? '' : extractSpecs(raw), qty, unit, status, question });
  }
  return dedupeLines(applyCategoryGuard(lines));
}



// Generic "tissue roll" must never confidently become Toilet Tissue Roll:
// Chettiar, toilet, Origami, Kimberley and other variants are separate items.
function applyTissueGuard(lines, catalogueNames) {
  for (const l of lines || []) {
    const t = String(l.customer_text || "");
    if (!/tissue\s*roll/i.test(t)) continue;
    if (/chettiar|toilet|origami|kimberley|premier|hrt/i.test(t)) continue;
    const opts = (catalogueNames || []).filter(n => /tissue roll|toilet roll/i.test(n));
    const list = opts.length ? [...new Set(opts)].slice(0, 8).join(" / ") : "Chettiar Tissue Roll / Toilet Tissue Roll / Origami Toilet Roll / Kimberley Toilet Roll / other exact variant";
    l.item = "Tissue Roll (confirm which)"; l.subcategory = "";
    l.status = "Needs confirmation";
    l.question = "Which tissue roll? " + list;
  }
  return lines;
}
// Preserve the customer's original line order even if the AI reorders rows.
function orderLinesBySource(lines, text) {
  const segs = splitOrderText(text).filter(x => !/^(a\s+)?new order$/i.test(x.trim()));
  const norm = x => String(x || "").toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
  const pos = l => {
    const ct = norm(l.customer_text);
    let i = segs.findIndex(seg => norm(seg) === ct);
    if (i >= 0) return i;
    i = segs.findIndex(seg => ct && (norm(seg).includes(ct) || ct.includes(norm(seg))));
    if (i >= 0) return i;
    const words = norm(l.item).split(" ").filter(w => w.length > 3 && !["tissue","roll","confirm","which"].includes(w));
    i = segs.findIndex(seg => words.some(w => norm(seg).includes(w)));
    return i >= 0 ? i : segs.length + 1;
  };
  return (lines || []).map((l, i) => [pos(l), i, l]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]);
}

// Every transcribed source line must survive parsing. AI rows that dropped
// a line (pickle/ketchup/Harpic) get that line back from the rule parser,
// in source order, Needs-confirmation preserved.
function reconcileWithSource(aiRows, text) {
  const fallback = parseOrder(text);
  const norm = x => normLine(String(x || "").replace(/^\d{1,3}\.\s+/, ""));
  const represented = f => (aiRows || []).some(r => {
    const a = norm(r.customer_text), b = norm(f.customer_text);
    return a && b && (a === b || a.includes(b) || b.includes(a)
      || (normLine(r.item) === normLine(f.item) && Number(r.qty) === Number(f.qty) && String(r.unit || "") === String(f.unit || "")));
  });
  const missing = fallback.filter(f => !represented(f));
  return orderLinesBySource(dedupeLines([...(aiRows || []), ...missing]), text);
}
async function parseOrderAI(env, text) {
  text = cleanOrderText(text); if(!text) return [];
  const rawLines = text.split(/\n+/).map(x=>x.trim()).filter(Boolean);
  if (rawLines.length > 10) {
    const out=[];
    for(let i=0;i<rawLines.length;i+=10) out.push(...await parseOrderAIChunk(env, rawLines.slice(i,i+10).join("\n")));
    return dedupeLines(orderLinesBySource(out, text));
  }
  return parseOrderAIChunk(env, text);
}
async function parseOrderAIChunk(env, text) {
  const fallback = parseOrder(text);
  if ((!env.AI && !env.GEMINI_API_KEY) || !text) return fallback;
  try {
    let cand=""; try{ const syn={flachi:'elaichi',papar:'paper',glasses:'glass',ketchap:'ketchup'}; const words=[...new Set(text.toLowerCase().replace(/[^a-z0-9 ]/g," ").split(/\s+/).filter(x=>x.length>2).map(x=>syn[x]||x))].slice(0,60); const rows=(await env.DB.prepare("SELECT name FROM catalogue_items").all()).results||[]; const scored=rows.map(r=>({n:r.name,s:words.filter(x=>r.name.toLowerCase().includes(x)).length})).filter(x=>x.s>0).sort((a,b)=>b.s-a.s).slice(0,40); cand=scored.map(x=>x.n).join(" | "); }catch(e){}
    const prompt = `You read wholesale office-supplies orders sent on WhatsApp in India. Split the message into order lines. Return EXACTLY one row per input line, in input order, never drop or merge a line (count the input lines first and match that count; a line you cannot match is Unmatched item with a question, not omitted). Ignore greetings, filler, table header rows (S.No/Particulars/Qty) and identity lines like company name/branch/person name. Handwriting misreads: FLACHI is elaichi, keep customer_text exact and ask to confirm. For each line return customer_text (exact original line), item (standard product name), subcategory (brand, size like A4/A3, GSM, pages, colour, type - joined with " \u00b7 ", empty if none), qty (number or null), unit (nos/pkt/box/case/bundle/bottle/kg/litre/spray/ream/roll/can or empty; pckt means pkt, 5 Sprays means qty 5 unit spray, 5 Litre means qty 5 unit litre). Never return rows for headings like Corrected Transcription, line numbers, or [unclear] alone. Never match across categories: elaichi is pantry not marker, Vim is cleaning not Aer freshener, tissue is not files/folders, paper glasses are not garbage covers, question (what staff must confirm, empty if clear). "200 pages 10 nos" means subcategory 200 pages, qty 10 nos. "5 pieces" means qty 5 nos. Map item to the EXACT catalogue name from this candidate list when it matches (brand is part of item name, e.g. Chettiar tissue -> Chettiar Tissue Roll): ${cand}. Ignore stop words like hi, a new order, please send. Reply ONLY with a JSON array, no other text. Message: ${JSON.stringify(text)}`;
    let raw = "";
    if (env.GEMINI_API_KEY) {
      const model = env.GEMINI_MODEL || "gemini-3.5-flash-lite";
      const gr = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, { method:"POST", headers:{"Content-Type":"application/json","x-goog-api-key":env.GEMINI_API_KEY}, body: JSON.stringify({contents:[{parts:[{text:prompt}]}], generationConfig:{temperature:0, maxOutputTokens:4000}}) });
      const gj = await gr.json().catch(() => ({})); raw = gj?.candidates?.[0]?.content?.parts?.map(p=>p.text||"").join("") || "";
      if (!gr.ok || !raw) {
        const why = "gemini parse HTTP " + gr.status + ": " + String(gj?.error?.message || "empty").slice(0, 120);
        try { await sysEvent(env, "warn", "ai_parse_fallback", why + "; trying Cloudflare text models"); } catch (_) {}
        raw = "";
      }
    }
    if (!raw && env.AI) {
      for (const model of ["@cf/meta/llama-3.3-70b-instruct-fp8-fast","@cf/meta/llama-3.1-8b-instruct"]) {
        try { const out = await Promise.race([env.AI.run(model, { messages: [{ role: "user", content: prompt }], max_tokens: 1800 }), new Promise((_,rej)=>setTimeout(()=>rej(new Error("ai timeout")),9000))]);
          raw = typeof out === "string" ? out : (out.response || out.choices?.[0]?.message?.content || "");
          if (raw && raw.includes("[")) break; } catch(e) { raw=""; }
      }
    }
    const match = raw.match(/\[[\s\S]*\]/); if (!match) return fallback;
    const rows = JSON.parse(match[0]);
    if (!Array.isArray(rows) || !rows.length) return fallback;
    if (fallback.length >= 5 && rows.length < Math.ceil(fallback.length * 0.5)) return fallback;
    const segs = splitOrderText(text).filter(s=>!/^(a\s+)?new order$/i.test(s.trim()));
    return reconcileWithSource(applyCategoryGuard(applyTissueGuard(rows.filter(r=>!isOcrArtefact(r.customer_text||r.item)).map((r,idx) => {
      const seg = String(r.customer_text || "").trim() || segs[idx] || segs.find(s=>String(r.item||"").toLowerCase().split(/\s+/).some(w=>w.length>3&&s.toLowerCase().includes(w))) || String(r.item||"");
      let item = String(r.item || "Unmatched item"), sub = String(r.subcategory || ""), q = String(r.question || "");
      if (/chettiar\s*tissue/i.test(seg)) { item="Chettiar Tissue Roll"; sub=""; q=""; }
      if (/mo[bp]\s*refill/i.test(seg)) { item="Mop Refill"; q=""; }
      let qty = r.qty == null ? null : Number(r.qty), unit = String(r.unit || "").toLowerCase();
      // Customer line wins over AI qty: prevents scrambled/invented quantities.
      const qu = extractQtyUnit(seg);
      if (qu) { qty = qu.qty; unit = qu.unit; }
      if (qty == null || !unit) q = (q + " Quantity/unit missing.").trim();
      return { customer_text: seg, item, subcategory: sub,
      qty, unit,
      status: q ? "Needs confirmation" : "Ready to review", question: q };
    }))), text);
  } catch(e) { try { await sysEvent(env,"warn","ai_parse_fallback","AI order parsing failed ("+String(e&&e.message||e).slice(0,140)+"); rule parser used"); } catch(_){} return fallback; }
}

// Every outgoing WhatsApp message (auto-reply, confirmation, manual chat
// reply, template) is stored in chat_messages so the Messages tab shows the
// full two-sided thread. Additive table; existing inbox stays incoming-only.
async function storeOutgoing(env, { customer_code = "", sender = "", kind = "text", body = "", wa_message_id = null, delivery_status = "sent", source = "auto" } = {}) {
  try {
    await ensureTables(env);
    let code = customer_code;
    if (!code && sender) code = (await env.DB.prepare("SELECT code FROM sender_codes WHERE sender=?").bind(sender).first())?.code || "";
    const r = await env.DB.prepare("INSERT OR IGNORE INTO chat_messages(customer_code,direction,kind,body,wa_message_id,delivery_status,source) VALUES(?,'out',?,?,?,?,?)")
      .bind(code, kind, String(body || "").slice(0, 4000), wa_message_id, delivery_status, source).run();
    return r.meta?.last_row_id || null;
  } catch(e) { return null; }
}
async function sendWhatsApp(env, to, text, source = "auto") {
  if (!env.WHATSAPP_TOKEN || !env.WHATSAPP_PHONE_ID || !to) return false;
  const res = await fetch(`https://graph.facebook.com/v21.0/${env.WHATSAPP_PHONE_ID}/messages`, { method: "POST", headers: { "Authorization": `Bearer ${env.WHATSAPP_TOKEN}`, "Content-Type": "application/json" }, body: JSON.stringify({ messaging_product: "whatsapp", to, type: "text", text: { body: text.slice(0, 4000) } }) });
  const out = await res.json().catch(() => ({}));
  if (!res.ok) await sysEvent(env,"error","whatsapp_send_failed","Automated WhatsApp send failed with status "+res.status);
  await storeOutgoing(env, { sender: to, kind: "text", body: text, wa_message_id: out.messages?.[0]?.id || null, delivery_status: res.ok ? "sent" : "failed", source });
  return res.ok;
}
// Pure helpers for the Messages inbox (unit-tested).
function chatPreview(kind, body) {
  const b = String(body || "");
  if (kind === "image") return "📷 Photo" + (b.replace(/^\[image order\]\s*/i, "").trim() ? " — " + b.replace(/^\[image order\]\s*/i, "").split("\n")[0] : "");
  if (kind === "audio" || kind === "voice") return "🎤 Voice note";
  if (kind === "document") return "📄 Document";
  if (kind === "video") return "🎥 Video";
  if (kind === "template") return b;
  return b.replace(/\[(?:image|document|audio|voice|video|message)[^\]]*\]\s*/gi, "").split("\n")[0] || b;
}
function windowOpen(lastIncomingAt, nowMs = Date.now()) {
  if (!lastIncomingAt) return false;
  const t = Date.parse(String(lastIncomingAt).replace(" ", "T") + (String(lastIncomingAt).endsWith("Z") ? "" : "Z"));
  return Number.isFinite(t) && nowMs - t < 24 * 3600 * 1000;
}


function addPackInfo(lines){
  for(const l of lines){
    const s=(l.item+" "+(l.subcategory||"")+" "+(l.customer_text||"")).toLowerCase(); const q=Number(l.qty)||0; l.pack_info="";
    if(/bisleri/.test(s)&&l.unit==="case") l.pack_info="1 case = 24 bottles"+(q?` · ${q} case = ${q*24} bottles`:"");
    else if(/copier paper a4|a4/.test(s)&&/copier|paper/.test(s)&&l.unit==="box") l.pack_info="1 box = 10 reams"+(q?` · ${q} box = ${q*10} reams`:"");
    else if(/copier paper a3|a3/.test(s)&&/copier|paper|tnpl/.test(s)&&l.unit==="box") l.pack_info="1 box = 5 reams"+(q?` · ${q} box = ${q*5} reams`:"");
    else if(/c-?fold/.test(s)&&l.unit==="box") l.pack_info="1 box = 20 packets"+(q?` · ${q} box = ${q*20} packets`:"");
    else if(/tissue napkin/.test(s)&&l.unit==="bundle") l.pack_info="1 bundle = 30 packets"+(q?` · ${q} bundle = ${q*30} packets`:"");
    else if(/paper cup/.test(s)){ l.pack_info="1 packet = 100 pieces"+(q&&l.unit==="pkt"?` · ${q} pkt = ${q*100} pieces`:""); if(!/\d+\s*ml/.test(s)){ l.question=((l.question||"")+" Confirm paper cup capacity (ml).").trim(); l.status="Needs confirmation"; } }
    else if(/sugar|coffee|tea/.test(s)) l.pack_info="By weight — adjust to packet weight";
    if(l.pack_info && l.question) l.question=l.question.replace(/Confirm (bottle size and )?bottles per case\/pkt\.?/i,"").replace(/Confirm packets per (box|bundle)\.?/i,"").replace(/Confirm brand, GSM, packets per box\.?/i,"Confirm brand and GSM.").trim();
    if(l.status==="Needs confirmation" && !l.question && l.qty!=null && l.unit) l.status="Ready to review";
  }
  return lines;
}
const TALLY_ITEMS=[["100 PAGES LONG NOTE BOOK", "nos", "4820"], ["10 1/2 x 4 1x2 Envelops White", "nos", "4817"], ["11 x 5 Maplitho White Cover", "nos", "4817"], ["1/4 Th Spiral S/o", "nos", "4820"], ["1/6th Spriral S/o", "nos", "4820"], ["1/8th Conference Pad", "nos", "4820"], ["1/8th Note Book Suraj", "nos", "4820"], ["1/8th Scribbling Pad Suraj", "nos", "4820"], ["1/8th Spiral S/o", "nos", "4820"], ["1QR 3 COL REGISTER", "nos", "4820"], ["1 Qr Attendance Register", "nos", "4820"], ["1 Qr Register Sd", "nos", "4820"], ["200 Pages Long Note Book", "nos", "4820"], ["200 Pages Note Bool", "nos", "4820"], ["2QR 2 COL REGISTER", "nos", "4820"], ["2QR ATTANDANCE IN/ OUT", "nos", "4820"], ["2qr Attandance Register", "nos", "4820"], ["2qr Register Sd", "nos", "4820"], ["2 Ring File A4", "nos", "4820"], ["3M 17 \" RED ABRASIVE PAD", "nos", "680530"], ["3M 17\" WHITE ABRASIVE PAD", "nos", "680530"], ["3QR 2 COL REGISTER", "nos", "4820"], ["3 QR REGISTER SD", "nos", "4820"], ["3qr Resin Sd Resin Register", "nos", "4820"], ["4qr Register Sd", "nos", "4820"], ["5 Qr Register Sd", "nos", "3802"], ["5qr Resin Cr Index Resin Register", "nos", "4820"], ["5QR SD RESIN REGISTER", "nos", "4820"], ["6qr Resin Bound Register with Index", "nos", "48201010"], ["7 O Clock Blade", "pkt", "821220"], ["7 x 4 Envelops Thick White", "nos", "4817"], ["8qr Resin Bound Register Sd", "nos", "48201010"], ["9 1/2 x 4 1/2 White Cover", "nos", "4817"], ["A4 L ACRYYLIX STAND", "nos", "39261099"], ["Acid", "nos", "280610"], ["ADD GEL REFIL", "nos", "8305"], ["Add Gel Twin Tip", "nos", "960820"], ["Adike Plate/bowl", "nos", "46021919"], ["Agarbathi", "pkt", "3307"], ["Airwick Automatic Set", "nos", "3307"], ["AIR WICK R.FRESH REFILL", "nos", "3307"], ["Ajs Box File 1465", "nos", "482030"], ["AKR JEERA RICE 30KG", "pkt", "10061010"], ["ALKALINE 23A3LR 505/12V", "nos", "85068090"], ["AMUL BUTTER MILK", "nos", "0902"], ["Apsara Copying Pencil Violet", "pkt", "96091000"], ["Apsara Glass Marking Pencil", "pkt", "9609"], ["Apsara Pencil", "pkt", "9609"], ["Automatic Freshner Refil/set", "nos", "3307"], ["Ball Pin 19 mm", "pkt", "7319"], ["Band Aid", "pkt", "3004"], ["Bank Pass Book 288 PAGES", "nos", "4820"], ["Battery Lithium", "nos", "8506"], ["Batti", "pkt", "33074100"], ["BAYARS COFFEE", "pkt", "0901"], ["Billing Paper 3\" 2 Ply Carbon", "nos", "4823"], ["BILLING PAPER 3INCH 2PLY CBL", "nos", "48239011"], ["Bilt Matrix 21.6 x 14", "nos", "4820"], ["Bilt Matrix 5 Subject Book", "nos", "4820"], ["BINDER CLIP 15MM", "pkt", "8305"], ["BINDER CLIP 19 MM", "pkt", "8305"], ["BINDER CLIP 25MM", "pkt", "8305"], ["BINDER CLIP 32MM", "pkt", "8305"], ["BINDER  CLIP 42 MM", "pkt", "8305"], ["Binder Clip 51 mm", "pkt", "8305"], ["Binding Brown Sheet", "nos", "4802"], ["BISCUIT PKT", "pkt", "190532"], ["Biscuits", "pkt", "190532"], ["Bisleri Water 250ml", "pkt", "2201"], ["BISLER WATER 500 ML", "CASE", "2201"], ["Bleaching Powder", "pkt", "282810"], ["Boroline Cream", "nos", "300490"], ["BOTTLE CLEANING BRUSH", "nos", "4202"], ["BOTTLE OPENER STEEL", "nos", "7323"], ["Boxfile 565 Pvc", "nos", "9608"], ["BOXFILE FULL PVC 565 NJS", "nos", "4820"], ["Box File Sangam", "nos", "482090"], ["Bridge Rectifier", "nos", "998719"], ["BRITANNIA WONDER CAKE", "nos", "190590"], ["Broom Stick Monkey 555", "nos", "960310"], ["BROOM STICK PLASTIC", "nos", "960390"], ["Brother DR -B021 Drum", "nos", "844399"], ["Brother TN B-21 Toner", "nos", "844399"], ["BROWN COVER 10 1/2 X 4 1/2", "nos", "4817"], ["Brown Cover 11 x 5", "nos", "4817"], ["BROWN COVER 9 1/2 X 4 1/2", "nos", "4817"], ["Brown Cover A3", "nos", "4817"], ["BROWN COVER A4", "nos", "4817"], ["Brown Cover F/S", "nos", "4817"], ["Brown Sheet DFS", "nos", "4817"], ["Brown Tape 2 \" Big Chettiars", "nos", "391990"], ["Brown Tape 3 inch 100 Mtrs", "nos", "39191000"], ["BROWN TAPE 3 INCH CHETTIARS", "nos", "391990"], ["BROWN TAPPE 1 INCH", "nos", "391990"], ["Bru Green Label", "pkt", "090190"], ["BRU INSTANT COFFEE 500 GRMS", "pkt", "2101"], ["Bru Sachet", "pkt", "2101"], ["Brush", "nos", "3808"], ["Brush Mop Road", "nos", "9603"], ["Bubble Sheet", "roll", "392390"], ["BUBBLE SHEET SMALL", "roll", "39239090"], ["Butter Paper", "nos", "4802"], ["BUTTON FOLDER CHETTIAR", "nos", "3926"], ["Cable", "pkt", "85444299"], ["Cable Tie", "pkt", "39269099"], ["CALCUATOR MJ 120 D", "nos", "84701000"], ["Calculator Dj 240d 14digits", "nos", "84701000"], ["Calcultor 12 Digit", "nos", "8470"], ["Calling Bell", "nos", "8531"], ["Camel Paste 300 Ml", "nos", "3505"], ["Camlin Gum 700ml", "nos", "35069991"], ["Camphor", "pkt", "0901"], ["Canon Black Pixma 70", "nos", "8338"], ["CANON CATRIDGE 790 BLACK INK", "nos", "32151190"], ["Canon Toner NPG 90", "nos", "8443"], ["Canon Tonner 057", "Not Applicable", ""], ["Canon Tonner 77a", "Not Applicable", ""], ["Cap Non Oven", "pkt", "6307"], ["Carbon Blue", "pkt", "481620"], ["Cash Memo Book 1/16th", "nos", "4820"], ["Cash Voucher 1/6tg S/p", "nos", "4820"], ["Castric Soda", "pkt", "2815"], ["Catch Table Salt/black Pepper", "nos", "091091"], ["Cd Marker", "nos", "9608"], ["CDR COVER", "nos", "3926"], ["Cello Paper Soft Pen", "nos", "9608"], ["CELLO TAPE 1/2 INCH", "nos", "391990"], ["Cello Tape 1 inch Chettiar", "nos", "391990"], ["CELLO TAPE 2 INCH CHETTIARS", "nos", "391990"], ["Cello Tape 3 inch Big Chettiars", "nos", "3919"], ["Ceramic Bowl/plate", "nos", "408928"], ["Ceramic Mug", "nos", "69120090"], ["C Fold Tissue Chettiars", "pkt", "4818"], ["Chalk Colour", "pkt", "960990"], ["Chalk White", "pkt", "960990"], ["CHART PAPER", "nos", "4802"], ["Check Cloth", "nos", "5208"], ["CHIKI JAR PAPERBOAT", "pkt", "890608"], ["Chisel Marker", "pkt", "7310"], ["CHOCOLATE PKT", "pkt", "1704"], ["Class Mate Lnb 200 Hard", "nos", "4820"], ["Cloth Cover 10 x 8", "nos", "4817"], ["CLOTH COVER A4", "nos", "4817"], ["CLOTH LINE COVER 11 X 5", "nos", "4817"], ["Cloth Line Cover A3", "nos", "4817"], ["Cloth Line Cover F/s", "nos", "4817"], ["COCA COLA/SPRITE/ MAZA", "nos", "2207"], ["Cockroach Paste", "nos", "3808"], ["Coconut Broom Thick", "nos", "960310"], ["Coffee Stalk", "pkt", "0901"], ["Coline Spray 250 Ml", "nos", "3402"], ["Coline Spray 500 Ml", "nos", "3402"], ["Collage File", "nos", "4820"], ["COLOUR SHEET A4", "pkt", "4802"], ["COMPATABLE TONER 137", "nos", "84439959"], ["Compatable Toner 152", "nos", "84439959"], ["COMPATABLE TONNER 88A/12A", "nos", "84439959"], ["Computer Label A4 Fine", "pkt", "4821"], ["Consolidated Marks Register", "nos", "4820"], ["Copy Gold A3", "pkt", "4802"], ["Copy Gold A4", "pkt", "4802"], ["Correction Pen", "nos", "9608"], ["Correction Tape", "nos", "9608"], ["Cothas Coffee Powder 500g", "pkt", "0901"], ["Cotton Roll", "pkt", "4802"], ["Crayons", "nos", "96091000"], ["CUTTER 1/2 INCH", "nos", "8214"], ["Cutter 1 inch Heavy with 5blade", "nos", "82077010"], ["CUTTER BLADE 1 INCH", "pkt", "8214"], ["Cutter Ikon 1 inch Thick", "nos", "8214"], ["Dabur Honey", "nos", "040900"], ["Dairy 2027", "nos", "4820"], ["Deepam Oil 1 Ltr Jar", "nos", "890601"], ["Deepam Oil Pkt", "pkt", "1518"], ["DELUXE SPRING FILE NANDI", "nos", "4820"], ["Dettol 5 Ltr Can", "can", "3004"], ["DETTOL ANTISEPTIC BOTTLE 750 ML", "nos", "3004"], ["DETTOL HAND WASH 5 LTR", "nos", "3401"], ["Dettol Hand Wash 900 Ml", "nos", "3401"], ["Dettol Hand Wash Pump", "nos", "3401"], ["DETTOL REFIL POUCH", "pkt", "3401"], ["DETTOL SOAP", "nos", "3401"], ["Diet Coke", "nos", "2207"], ["DIETHYL ETHER", "nos", "29094100"], ["Doctor Pad Cube", "pkt", "4820"], ["Domex Fl Cleaner", "nos", "3808"], ["DOOPAM", "pkt", "9603"], ["DOOPAM-1", "pkt", "960310"], ["Double Sided Cello Tape 1 Ich", "nos", "3919"], ["Double Sided Foam Tape 1\" 3m", "nos", "3919"], ["Double Sided Foam Tape 1/2\" 3m", "nos", "3919"], ["Double Sided Foam Tape 1 inch", "nos", "391990"], ["DRAINEX POUCH", "pkt", "2806"], ["DRAWING PIN HIRA BRASS", "pkt", "7319"], ["Drum 2570 Toner", "nos", "84439959"], ["Drymop Refil", "nos", "96039000"], ["Dry Mop Stick", "nos", "9603"], ["D T File", "nos", "482010"], ["Duplicate Book 1/8th", "nos", "4820"], ["Duracel 2 1.5 Volts", "nos", "9609"], ["DURACELL BATTERRY AAA", "nos", "850680"], ["Duracell Battery AA", "nos", "850680"], ["Duracell C2 Battery", "pkt", "85068090"], ["Dust Bin Leg Press", "nos", "4202"], ["Dust Bin Round/square", "nos", "4202"], ["Dust Bin with Lid Swing", "nos", "4202"], ["DUSTER ORDINARY FEATHER", "nos", "9603"], ["Dust Pan Heavy", "nos", "4202"], ["DVD SPINDLE OF 100 NOS", "nos", "852341"], ["Dyna Flex Cover 24 x 24", "nos", "39232100"], ["Dyna Flex Cover A3", "nos", "39232100"], ["Dyna Flex Cover F/s", "nos", "39232100"], ["ELAICHI", "pkt", "090831"], ["EPSON 003 BLAC", "nos", "321519"], ["Epson 005 Blk Ink", "nos", "321519"], ["EPSON CAR 008", "nos", "9612"], ["Epson Cart 664 Meganta", "nos", "3215"], ["Epson Catr 664 Cyan", "nos", "3215"], ["Epson Catr 664 Yellow", "nos", "3215"], ["Epson Ink Cart 664 Black", "nos", "3215"], ["EPSON RIBBON CART ERC 39", "nos", "9612"], ["Epson T77418 Ink Blk", "nos", "321511"], ["Epson TMU 220D", "nos", "9612"], ["Eraser", "nos", "4016"], ["Eraser Apsara Small", "nos", "4016"], ["EVER READY BATTERRY AA", "nos", "8506"], ["Exam Pad", "nos", "48201090"], ["Exo Tub Bar", "nos", "3405"], ["Extension Clip", "pkt", "39261019"], ["Fevicol Tube", "nos", "3506"], ["Feviquick", "nos", "3506"], ["Fevistick", "nos", "3506"], ["Finar Dry Solvent 500 Ml", "nos", "2909"], ["FINAR ISO PROPOLANE 2.5 LTR", "nos", "2909"], ["FLAIR PEN", "nos", "9608"], ["FLAP INDEX 3M 1 INCH", "pkt", "392650"], ["FLAT FILE", "nos", "820310"], ["FLOOR MAT FIBRE BIG/rubber", "nos", "5705"], ["Floor Tape", "nos", "3919"], ["Foam 12 mm", "roll", "39201011"], ["From Register 2qr", "nos", "4820"], ["GARBAGE BOX EXTRA LARGE", "nos", "481910"], ["GARBAGE BOX MEDIUM", "nos", "481910"], ["Garbage Cover Big Jumbo", "pkt", "3923"], ["Garbage Cover Large", "pkt", "3923"], ["Garbage Cover Medium", "pkt", "3923"], ["Garbage Cover Small", "pkt", "392321"], ["Garbage Cover Xl", "pkt", "392321"], ["Gem Clip 26 mm Vikram", "pkt", "9609"], ["Gem Clip 35 mm Parker", "pkt", "8305"], ["GINGER POWDER", "pkt", "09101210"], ["GLADE ONE TOUCH", "nos", "3307"], ["Glass Cleaner 5 Ltr", "can", "3402"], ["Glass Wiper", "nos", "96039000"], ["Glittering Pen Set", "pkt", "9608"], ["GLOSSY SHEET", "pkt", "4811"], ["Gloves", "set", "8016"], ["Glue Stick", "nos", "350610"], ["Godrej Aer Pocket Gel", "pkt", "3307"], ["Good Life Slim Milk", "pkt", "040120"], ["GRAPH SHEET", "pkt", "4820"], ["Grb Ghee", "nos", "0405"], ["Green Label Coffee Powder", "pkt", "2101"], ["Green Sheet F/s", "pkt", "4802"], ["GREEN TAG", "pkt", "4820"], ["Green Tea Lipton Pkt of 100", "pkt", "0902"], ["GREEN TEA PKT OF25", "pkt", "09021020"], ["GREEN TEA TWINNINGS PKT OF 100", "pkt", "0902"], ["Gum 743", "nos", "3506"], ["Haldirams", "pkt", "210690"], ["Hand Gloves Set", "pkt", "8016"], ["HAND MADE BOARD", "nos", "4802"], ["Hand Wash Dispenser", "nos", "39249090"], ["HAND WASH REFIL", "nos", "3402"], ["HARPIC 5 LTR", "can", "38089490"], ["Harpic Flushomatic Mono", "nos", "340220"], ["HARPIC HYGIENIC BLOCK", "nos", "3402"], ["Harpic Power", "nos", "3808"], ["Hauser Pen", "nos", "9608"], ["Highligheter Set of 5", "set", "960820"], ["High Lighter Faber Castle", "nos", "960820"], ["Highlight File", "nos", "4820"], ["Hit Spray", "nos", "3808"], ["Hole Guard", "pkt", "4820"], ["Hook", "pkt", "830401"], ["Horlicks/boost/bournvita", "nos", "890103"], ["HP 730 130ML CYAN INK", "nos", "844399"], ["HP 730 130 ML MAT BLK", "nos", "844399"], ["HP 730 130 ML M/C/Y/G/PHOTO BLK", "nos", "844399"], ["HP 730 130ML MEGANTA INK", "nos", "844399"], ["HP 730 130ML YELLOW INK", "nos", "844399"], ["Hp Gt53 Black Bottle", "nos", "321511"], ["H P  Toner 79A", "nos", "8443"], ["H.P.TONNER 88 A", "nos", "8443"], ["Hp Tonner CF277A", "nos", "844399"], ["HRT DISPENSER (MANUAL)", "nos", "392490"], ["HRT TISSUE TOLL 20CM", "pkt", "48182000"], ["ID CARD PP COVER", "pkt", "39261019"], ["Index 1 - 20 Set", "pkt", "3926"], ["INDUCTION STOVE PRESTIGE", "nos", "85166000"], ["Ink Waterman", "nos", "3215"], ["INSULATION TAPE", "nos", "3919100"], ["Jaggery", "pkt", "1701"], ["J Cloth", "roll", "63071090"], ["Jeera", "pkt", "090931"], ["J K COPIER A 3", "pkt", "480256"], ["J K COPIER A4", "pkt", "480256"], ["J K Copier A4 70 Gsm", "pkt", "48025610"], ["J K Copier A4 80 Gsm", "pkt", "480256"], ["J K COPIER A5", "pkt", "4802"], ["J K COPIER F /S", "pkt", "480256"], ["J K EXCEL BOND 100 GSM A4", "pkt", "480256"], ["J K Excel Bond 85 Gsm", "pkt", "480256"], ["KELLOG CHOCOS", "pkt", "890149"], ["KEY BOARD DELL/HP", "nos", "84716040"], ["Key Chain", "nos", "3926"], ["K G Cardboard Big", "nos", "4802"], ["KG Card Board Thick Heavy", "nos", "48021010"], ["KIMBERLEY TOILET ROLL", "box", "48181000"], ["KING SIZE NOTE BOOK 200 PAGES", "nos", "4820"], ["KISSAN KETCHUP", "pkt", "21032000"], ["KITCHEN ROLL", "pkt", "4803"], ["KITCHEN WIPES", "nos", "96039000"], ["KITKAT/MUNCH/SNIKKERS", "pkt", "890105"], ["Knife", "nos", "9017"], ["Kores Eraser Ex Bottle", "nos", "38249024"], ["LAPTOP CLEANING KIT", "pkt", "3808"], ["LAPTOP STAND", "nos", "76169910"], ["LAYS", "pkt", "2005"], ["Lemon", "nos", "05055000"], ["LEMON GRASS OIL 1 LTR", "can", "33074900"], ["LEMONS", "nos", "08059"], ["LEMON TE DIP TETLEY", "pkt", "0902"], ["Levista Coffee", "pkt", "2101"], ["L FOLD TISSUE", "pkt", "48182000"], ["Lifebuoy Hand Wash", "nos", "3401"], ["Lizol 1 Ltr", "nos", "3808"], ["LIZOL 2 LTR", "nos", "38089372"], ["L Type Folder Dataking A4", "nos", "3926"], ["L Type Folder F/s", "nos", "3926"], ["LUXOR SIGN PEN SET", "pkt", "7310"], ["MAGGI", "pkt", "21069099"], ["Magnetic Duster", "nos", "96032900"], ["Magnifying Glass", "nos", "90029000"], ["Mag Rack Omega", "nos", "39261019"], ["Masking Tape 1 1/2 inch", "nos", "3919"], ["MASKING TAPE 1 INCH", "nos", ""], ["MASKING TAPE 2 1/2INCH", "nos", "481141"], ["MASKING TAPE 2 INCH", "nos", "3919"], ["MASKING TAPE 3/4\"", "nos", "481141"], ["MASK NON OVEN", "pkt", "6307"], ["Match Box", "pkt", "5208"], ["MATERIAL INWORD REGISTER", "nos", "4820"], ["Measurement Tape", "nos", "90178010"], ["Metal Scale", "nos", "9017"], ["MICRO FIBRE CLOTH", "nos", "5208"], ["Micro Meter 25mm - 50mm", "nos", "901730"], ["MILK POWDER NESTLE", "pkt", "04022990"], ["MILTON FLAST 1/2/LTRS", "nos", "3924"], ["Min Cream", "nos", "340590"], ["Montex Mega Top Pen", "nos", "9608"], ["Moonfils Chocos", "pkt", "890800"], ["MOOV PAIN RELIEF", "nos", "8901"], ["Mop Clip", "nos", "9603"], ["Mop Cloth -Duster Cloth", "nos", "5208"], ["Mop Refill", "nos", "9603"], ["Mop Stick Thread Metal Rod", "nos", "9603"], ["Mop Wiper Multipurpose", "nos", "960390"], ["Mosquito Bat", "nos", "4820"], ["Mosquito Mat/refil", "nos", "3808"], ["Mouse Hp Wired/wireless", "nos", "847160"], ["MOUSE PAD", "nos", "8471"], ["MOUTH FRESHMER SOMP", "pkt", "2008"], ["MOUTH FRESHNER SOMP COLOURED", "pkt", "2008"], ["Mtr Badam Powder", "nos", "2106"], ["Mug", "nos", "4202"], ["NANDI BOX FILE 955", "nos", "482030"], ["NANDI BOXFILE IBID", "nos", "48203000"], ["Nandi File 540", "nos", "48203000"], ["NAPTHALENE BALS", "pkt", "2902"], ["Nataraj Pencil", "pkt", "9609"], ["NESCAFE COFFEE 200 G", "pkt", "210111"], ["Nescafe Small Sachets Pkts", "pkt", "2101"], ["Nescafe Sunrise Preimuim", "pkt", "2101"], ["Nimyle", "nos", "3808"], ["Note Book Elastic", "nos", "48201020"], ["Odanel", "nos", "330749"], ["OMEGA ALTOP DAMPER", "nos", "3919"], ["Omega Duster", "nos", "392610"], ["Omega Tape Dispenser", "nos", "392610"], ["OMEGA TRAY SET", "nos", "392610"], ["ORIGAMI /PREIMIER TISSUE BOX", "pkt", "48182000"], ["ORIGAMI TOILET ROLL", "pkt", "48181000"], ["OUT WORD MATERIAL REGISTER", "nos", "4820"], ["OVAL YOYO ELASTIC", "nos", "39269099"], ["Paint Brush", "nos", "9603"], ["PAINT FABER CASTLE FABRIC", "nos", "32139000"], ["PANASONIC KXTS400 TELEPHONE", "nos", "851711"], ["Panfix TAPE CAN", "pkt", "39199"], ["Paper 70 Gsm 15x12x1 Blank", "pkt", "482040"], ["PAPER 75 GSM", "pkt", ""], ["PAPER 80GSM", "pkt", ""], ["Paper Boat Juice", "Not Applicable", ""], ["PAPER BOAT JUICES", "pkt", "890608"], ["PAPER CUP 90 ML", "pkt", "4823"], ["Paper Cup ITC 150 Ml", "pkt", "4823"], ["Paper Plate", "pkt", "8423"], ["PAPER PLATE VERY SMALL", "pkt", "8423"], ["Paper Trimmer A4/F/S", "nos", "84411010"], ["Paper Weight", "nos", "701399"], ["Parachute Coconut Oil", "nos", "8413"], ["PARRYS/MADDUR SUGAR 1 KG", "pkt", "170114"], ["Pass Book 288 Pages J Jain", "nos", "4820"], ["Patti Clip", "pkt", "3920"], ["Patti Roll", "roll", "3920"], ["Patti Strapping Roll Hi Printed", "nos", "3920"], ["PEN", "nos", "9608"], ["Pen Dooms", "nos", "9608"], ["Pendrive Sandisk 64GB", "nos", "85235100"], ["Pen Nataraj Mist", "pkt", "9608"], ["Pen Pencil", "nos", "9609"], ["Pen Pentel", "nos", "9608"], ["Pen Pentonic", "nos", "9608"], ["PEN SHAPE", "nos", "9608"], ["Pen Stand Heavy", "nos", "392610"], ["Pepsi Black 250 Ml Can", "nos", "2202"], ["Permanent Marker Black", "nos", "9608"], ["Permanent Marker Blue", "nos", "9608"], ["Permanent Marker Green", "nos", "9608"], ["Permanent Marker Red", "nos", "9608"], ["PETTY CASH REGISTER 6QR", "nos", "4820"], ["Phenoyl 1 Ltr", "nos", "380894"], ["Phenoyl Herbal 5 Ltr", "nos", "3808"], ["Piano File", "nos", "48203000"], ["PICKLE", "nos", "2001"], ["Pilot V5 Pen", "nos", "9608"], ["Pitambari Powder", "pkt", "3401"], ["Plastic Box", "nos", "4202"], ["Plastic Bucket", "nos", "4202"], ["Plastic Button Folder", "nos", "3926"], ["Plastic Clear Sheet A4 Thick", "nos", "3926"], ["Plastic Clear Sheet F/s", "nos", "3926"], ["PLASTIC COATED GEM CLIPS", "pkt", "8305"], ["Plastic Cover", "nos", "3926"], ["Plastic Folder Gold Clip File", "nos", "3926"], ["PLASTIC SPOON", "pkt", "39241090"], ["Plastic Thread", "nos", "3923"], ["Plastic Tray", "nos", "39241090"], ["Plastic Tub Big", "nos", "4202"], ["Plotter Roll 8 inch", "nos", "84716025"], ["Plottter Roll 24 inch", "nos", "4802"], ["PLOTTTER ROLL 36 INCH", "nos", "480256"], ["Polyseta Doubleside Tape 12mm", "nos", "391990"], ["Post It Pad 3 in 1", "pkt", "482090"], ["Post It Pad 3 x 3", "pkt", "482090"], ["Post It Pad 3 x 5", "pkt", "482090"], ["PRIL", "nos", "3402"], ["Printing & Embosing", "nos", "998912"], ["PULPY ORANGE 250ML", "nos", "22029920"], ["Punching Machine Dp 480", "nos", "847290"], ["Punching Machine DP 600", "nos", "847290"], ["Punching Machine DP 800", "nos", "84729010"], ["Punching Machine DP 900", "nos", "8472"], ["Punchin Machine Dp 700", "nos", "846241"], ["Punchless File", "nos", "3926"], ["Push & Pull Sticker", "pkt", "39199010"], ["RAGGI COOKIES", "pkt", "19053100"], ["Rankan Alchol 2.5 Ltr", "nos", "2905"], ["Rat Glue Mat", "nos", "3506"], ["Recharchable Battery", "set", "85071000"], ["RED LABEL NATURAL 1 KG", "pkt", "090230"], ["Refil Pentel", "nos", "9608"], ["Resin 3 QR 3CR Register", "nos", "4820"], ["Resin Bound 3QR 3 CR  Index", "nos", "4820"], ["Resin Bound 8qr 3 CR", "nos", "4820"], ["Resin Bound Register 7qr", "nos", "4820"], ["Resin Bound Stock Reg 3qr", "nos", "4820"], ["Reynods Aerosoft Gold Pen", "nos", "96081019"], ["Reynolds Pen", "nos", "9608"], ["Rigit Sheet", "pkt", "3926"], ["Rin Bar Soap", "nos", "3405"], ["Room Freshner", "nos", "3307"], ["Rubber Band Nylon", "pkt", "4016"], ["Rulled Sheet", "pkt", "4820"], ["Rulled Sheet Cut", "pkt", "4820"], ["Sabeena", "pkt", "3405"], ["SAFETY HELMETS", "nos", "6506"], ["Salt Tata", "pkt", "2501"], ["SANITIZER", "nos", "3808"], ["Satin Ribbon", "nos", "58063200"], ["SAUCE", "pkt", "2103"], ["Scale", "nos", "9017"], ["Sciscor Big", "nos", "8213"], ["Scisscor Small", "nos", "8213"], ["Scissor Medium", "nos", "482030"], ["SCOTCH TAPE", "nos", "3919"], ["Screw Driver Set", "pkt", "820540"], ["Scrotch Brite", "nos", "9603"], ["Scrotch Brite Heavy", "nos", "9603"], ["Scrub Sponge", "nos", "9603"], ["Scrub Steel", "nos", "9603"], ["Seal", "nos", "40169330"], ["SELF LOCK COVER 14 X 10 62.5 MICR", "nos", "392321"], ["SELF LOCK COVER 8 X 10", "pkt", "8016000"], ["Self Lock Covers", "pkt", "3923"], ["Shampoo Sachet", "pkt", "33051010"], ["Sharpener", "nos", "8214"], ["SHARPENER WITH CAP", "nos", "8214"], ["Shoe Cover Non Woven", "pkt", "401511"], ["Shrink Strechable Wrap", "nos", "3920"], ["SHRINK WRAP 100MM", "roll", "39201019"], ["SHRINK WRAP 300MM", "roll", "39201019"], ["Single Punch Kangaroo", "nos", "8477"], ["Soal Oil 1 Ltr", "nos", "340120"], ["Soap Box", "nos", "830401"], ["Soap Oil Can", "nos", "340120"], ["Soft Board", "nos", "450490"], ["Soft Board Pin Deepika", "pkt", "7319"], ["SOLDERING WIRE/PASTE", "nos", "83119000"], ["Sparkle Copier A3", "pkt", "48025610"], ["Sparkle Paper 80gsm A4", "pkt", "4802"], ["Spike Buster", "nos", "8536"], ["Spiral Ring", "pkt", "3921610"], ["Spring File Chettiars Thick", "nos", "4820"], ["SPRING FILE KAKI", "nos", "48203000"], ["SPRING FILE KAKI THICK", "nos", "48023000"], ["Spring File Thick", "nos", "4820"], ["Stamp Pad Chelpark Blue", "nos", "8472"], ["Stamp Pad Ink", "nos", "9612"], ["Stand for Board", "nos", "73269099"], ["Staper Mini - 10", "nos", "8472"], ["Stapler 10d", "nos", "847290"], ["Stapler Heavy Hd1217", "nos", "847290"], ["Stapler Hp 45", "nos", "8472"], ["Stapler No 10", "nos", "961220"], ["STAPLER PIN 23/17", "pkt", "8304"], ["Stapler Pin 24/6", "pkt", "8304"], ["Stapler Pin No 10", "pkt", "830401"], ["Stapler Pin Remover", "nos", "84729099"], ["STEEL CHEESE GRATER", "nos", "732399"], ["Steel Container", "nos", "7323"], ["STEEL  DUST BIN", "nos", "732310"], ["STEEL GLASS", "nos", "7323"], ["Steel Spoon/fork Medium", "nos", "8215"], ["Steel Water Bottle", "nos", "7323"], ["STOCK REGISTER 3QR", "nos", "4820"], ["SUGAR", "pkt", "1701"], ["Sugar Cubes", "pkt", "1701"], ["SURF EXCEL SOAP BAR", "nos", "1"], ["SURF/HENKO SOAP POWDER", "pkt", "3405"], ["Surgical Gloves", "pkt", "401511"], ["TABLE CALENDER 2027", "nos", "49100090"], ["Tag", "pkt", "482030"], ["Tag File", "nos", "4820"], ["Tape Dispenser Heavy 3\"/2\"", "nos", "39261099"], ["TASKI R1", "can", "34029011"], ["Taski R2 5 Ltr", "can", "3402"], ["Taski R5 5ltrs", "can", "3402"], ["Taski R6 5 Ltr", "can", "3402"], ["TATA GOLD TEA 1 KG", "pkt", "0902"], ["TEA 250 GRM", "pkt", "09023020"], ["TEADIPS BAG TAJMAHAL 100PKT", "pkt", "0902"], ["TEA FILTER STEEL HEAVY", "nos", "7323"], ["Tea Powder 500 Grms", "pkt", "0902"], ["Tea Red Label 1 Kg", "pkt", "0902"], ["TEA TAJ MAHAL 500 GRM", "pkt", "09023020"], ["Tetley Green Tea Pkt of 100 G/M/L", "pkt", "0902"], ["THERMAL LABELS 6 X 4", "roll", "48219090"], ["Thermocol 3/4 Th", "pkt", "3921"], ["Thinner", "nos", "33824"], ["Thread Roll", "pkt", "5603"], ["Tide Detergent Powder", "pkt", "3405"], ["Tissue Dispenser Cube White", "nos", "39249090"], ["Tissue Paper Facial Box", "pkt", "4818"], ["Tissue Paper Pkt 100 Nos", "pkt", "4818"], ["TNPL A4 80 GSM", "pkt", "48025790"], ["TNPL Copier A4 75 GSM", "pkt", "480257"], ["Toilet Cleaning Brush Heary", "nos", "960390"], ["Toilet Tissue Roll", "pkt", "4818"], ["Tonner Black 12A", "nos", "8443"], ["Tonner  Catridge", "nos", "4280"], ["Tooth Brush", "nos", "9603"], ["Tooth Paste Colgate", "pkt", "33061020"], ["Tooth Pic", "pkt", "482360"], ["Torch Light", "nos", "8513"], ["TO REGISTER 2QR", "nos", "4820"], ["Towel", "nos", "5208"], ["TPLINK UBS ADAPTER", "nos", "85176290"], ["Transport Charges", "Not Applicable", ""], ["TURMERIC POWDER", "pkt", "09103030"], ["Tvs Speed 40 Star Ribbon", "nos", "96121010"], ["Umbrella", "nos", "6601"], ["UNIBALL PEN 157", "nos", "9608"], ["Unomax Pen", "nos", "9608"], ["Urinal Cake", "nos", "330749"], ["URINAL SCREEN", "nos", "330749"], ["URUD DAL", "pkt", "0713200"], ["VGA CABLE", "pkt", "9608"], ["Vim Bar", "nos", "3405"], ["Vim Drop", "nos", "3402"], ["Visiting Card Holder 240 Cap", "nos", "3926"], ["VISITORS BOOK BIG", "nos", "4820"], ["VOUCHER BOX FILE SANGAM", "nos", "482090"], ["Wages and Muster Roll", "nos", "48201010"], ["WALL CALENDER 2027", "nos", "49100090"], ["WALL CLOCK OREVA", "nos", "91051900"], ["Water Bottle 1 Ltr", "nos", "3926"], ["WATER DISPENSER TAP", "can", "39"], ["WATER GLASS 250 ML", "pkt", "7013"], ["Web Comb", "nos", "9603"], ["Wet Tissue", "pkt", "4818"], ["Whisper Ultra Xl", "pkt", "961900"], ["WHITE BOARD", "nos", "9610"], ["White Board  Marker Black", "nos", "9608"], ["White Board Marker Blue", "nos", "9608"], ["White Board Marker Green", "nos", "9608"], ["White Board Marker Red", "nos", "9608"], ["White Chalk Dustless", "box", "960990"], ["White Cover A4", "nos", "4817"], ["WOODEN SPOON/FORK", "pkt", "4420"], ["WORLD ONE DISPLAY FILE", "nos", "3926"], ["World One Milky File(Stick File)", "nos", "3926"], ["World One Report File", "nos", "3926"], ["WROLD ONE MILKY FILE(STICK FILE)", "nos", "3926"], ["YELLO CLOTH", "nos", "5208"], ["Yoyo Clip", "nos", "3923"], ["Zip Folder F/S", "nos", "3926"]];
async function fillRememberedBrands(env, code, lines){
  for(const l of lines){ if(!l.subcategory && l.item!=="Unmatched item"){ const r=await env.DB.prepare("SELECT subcategory FROM customer_brand_prefs WHERE customer_code=? AND item=?").bind(code,l.item).first(); if(r&&r.subcategory){ l.subcategory=r.subcategory; l.brand_source="remembered"; } else l.brand_source=""; } else if(l.subcategory) l.brand_source="customer"; }
  return lines;
}
async function saveBrandPrefs(env, code, lines){
  for(const l of lines||[]){ if(l.item && l.item!=="Unmatched item" && l.subcategory) await env.DB.prepare("INSERT INTO customer_brand_prefs(customer_code,item,subcategory) VALUES(?,?,?) ON CONFLICT(customer_code,item) DO UPDATE SET subcategory=excluded.subcategory,confirmed_at=CURRENT_TIMESTAMP").bind(code,l.item,l.subcategory).run(); }
}
async function parseWithCatalogue(env, customer, text) {
  text = cleanOrderText(text); if(!text) return [];
  const lines = await parseOrderAI(env, text);
  let custom = { results: [] };
  try { custom = await env.DB.prepare("SELECT name,aliases FROM catalogue_items").all(); } catch(e) {}
  for (const l of lines) if (l.item === "Unmatched item") {
    const ctNorm = " " + normLine(l.customer_text) + " ";
    let hit = (custom.results || []).find(c => [c.name, ...(c.aliases || "").split(",")].some(a => { const an = normLine(a); return an.length > 3 && ctNorm.includes(" " + an + " "); }));
    if (!hit) { const generic = ["pkt","box","case","nos","please","send","add","check","human","image","received","media","stored","unclear","corrected","white","paper","item","items","quantity","particulars","description","product","unit","rate","amount","name","glass","glasses","cleaner","tissue","roll","rolls","pack","packet","bottle","water","confirm"];
      const words = normLine(l.customer_text).split(/\s+/).filter(w => w.length >= 4 && !generic.includes(w)); let best = 0, bestWord = ""; for (const c of custom.results || []) { const cwords = normLine(c.name).split(/\s+/); const matched = words.filter(w => cwords.some(cw => cw === w || cw === w.replace(/s$/,"") || w === cw.replace(/s$/,""))); if (matched.length > best) { best = matched.length; bestWord = matched[0] || ""; hit = c; } }
      if (best < 2 && !(best === 1 && bestWord.length >= 5 && hit && normLine(hit.name).split(/\s+/).length <= 2)) hit = null; }
    if (hit) { l.item = hit.name; l.question = "Matched from catalogue - confirm exact variant"; l.status = "Needs confirmation"; }
  }
  for(const l of lines){ if(/chettiar\s*tissue/i.test(l.customer_text)){l.item="Chettiar Tissue Roll";l.subcategory="";l.question="";l.status="Ready to review";} if(/mo[bp]\s*refill/i.test(l.customer_text)){l.item="Mop Refill";l.question="";l.status="Ready to review";} }
  applyCategoryGuard(applyTissueGuard(lines, (custom.results || []).map(c => c.name)));
  const ordered = dedupeLines(orderLinesBySource(lines, text)).filter(l=>!isOcrArtefact(l.customer_text) && !/^(a\s+)?new$/i.test(String(l.customer_text).trim()) && cleanOrderText(l.customer_text));
  try { await fillRememberedBrands(env, customer || "", ordered); } catch(e) {}
  addPackInfo(ordered);
  for (const l of ordered) {
    try { const row = await env.DB.prepare("SELECT default_rate FROM customer_rates WHERE customer_code=? AND item=? AND unit=?").bind(customer || "", l.item, l.unit).first(); l.previous_rate = row ? row.default_rate : null; } catch(e) { l.previous_rate = null; }
    l.rate = l.previous_rate;
  }
  return ordered;
}

// Vision OCR, accuracy-first two-pass. Deepika gave explicit permission on
// 2027-01-01 to submit "agree" for Meta Llama 3.2 Vision on her Cloudflare
// account (error 5016 otherwise); no other terms/payments are accepted.
// Pass 1 transcribes every line; pass 2 (different model) verifies the
// transcript against the photo line by line. Fallbacks: Gemma 4 (OCR/
// handwriting), Mistral Small 3.1 (non-gated). Unclear stays [unclear].
const VISION_MODELS = ["@cf/meta/llama-3.2-11b-vision-instruct", "@cf/google/gemma-4-26b-a4b-it", "@cf/mistralai/mistral-small-3.1-24b-instruct"];
function bytesToBase64(bytes) { let bin=""; for (let i=0;i<bytes.length;i+=32768) bin += String.fromCharCode(...bytes.subarray(i,i+32768)); return btoa(bin); }
function visionText(out) {
  if (typeof out === "string") return out;
  const c = out?.choices?.[0]?.message?.content ?? out?.response ?? out?.result?.response ?? "";
  if (Array.isArray(c)) return c.map(x => x?.text || "").join("\n");
  return String(c || "");
}
async function runVisionModel(env, model, dataUrl, prompt, timeoutMs) {
  const input = model.includes("llama-3.2-11b-vision")
    ? { image: dataUrl.replace(/^data:[^;]+;base64,/, ""), prompt, max_tokens: 2500 }
    : { messages: [{ role: "user", content: [{ type: "text", text: prompt }, { type: "image_url", image_url: { url: dataUrl } }] }], max_tokens: 2500 };
  let timer;
  try {
    return await Promise.race([
      env.AI.run(model, input),
      new Promise((_, rej) => { timer = setTimeout(() => rej(new Error("vision timeout")), timeoutMs); })
    ]);
  } catch (e) {
    // Authorised 2027-01-01: accept Meta Llama license once, then retry.
    if (model.includes("llama-3.2-11b-vision") && /5016|agree/i.test(String(e && e.message || e))) {
      await env.AI.run(model, { prompt: "agree" });
      return await env.AI.run(model, input);
    }
    throw e;
  } finally { clearTimeout(timer); }
}
// Gemini vision primary when GEMINI_API_KEY secret is present. Deepika
// accepted free-tier data use on 2027-01-01 ("iam ok with this": content may
// be used to improve Google products with human review). Key lives only as a
// Worker secret, never chat/GitHub. Any failure falls back to Cloudflare chain.
const VISION_PROMPT = "Transcribe this wholesale order photo EXACTLY, line by line, top to bottom. Silently count the order rows and the highest serial number if numbered - NEVER write the count, highest serial, verification or any commentary in your output. Output EVERY order row exactly once, in photo order, prefixed with its serial number as 'N. ' (use the printed/handwritten serial; if rows are unnumbered, number them sequentially 1, 2, 3...). Before finishing, silently check your serial sequence has NO gaps and the row count matches; re-scan for any missing serial. Do NOT output that check. Do NOT summarise, merge, skip or invent items. Preserve item wording, brand/size, quantity and unit exactly; quantity and unit on the SAME line as the item (merge a wrapped quantity from the next line, e.g. 'Paper glass' over '2 pkt' becomes one line). Common Indian wholesale words that handwriting makes ambiguous: elaichi (not FLACHI), pickle, ketchup, Harpic, paper glass, tissue roll - read the letters carefully and mark [unclear] if unsure rather than guessing a different word. If crossed out and corrected, write corrected value + [corrected]. IGNORE the table header row (S.No / Particulars / Item / Qty / Unit), letterhead, shop/company name, address, date, greetings and page numbers - never output them as rows. Output ONLY the numbered item lines themselves: NO heading, NO count/highest-serial/verification/rows commentary, NO 'Quantity:' labels, NO Note:/Summary:/prose, NO markdown/bullets, [unclear] only inline after the unclear word, no explanation before or after the lines.";
function visionVerifyPrompt(draft) {
  const missing = missingSerials(draft);
  return "You are verifying a transcription of a wholesale order photo. Compare the draft below against the photo LINE BY LINE, top to bottom. Silently count rows/highest serial - never write counts or verification commentary. Output ONLY the corrected item lines: every order row exactly once, in photo order, prefixed 'N. ' with its serial number, preserving item wording, brand/size, quantity and unit exactly, quantity/unit on the SAME line as the item. Add any row the draft missed" + (missing.length ? " - the draft is MISSING serial number(s) " + missing.join(", ") + ", find those rows in the photo" : "") + ", remove any row not in the photo, fix misread words/quantities/units (elaichi not FLACHI; check pickle, ketchup, Harpic, paper glass letter by letter), keep [corrected] for crossed-out corrections, mark unreadable words [unclear] instead of guessing. Silently check your final serial sequence has no gaps; do not output that check. IGNORE table header row (S.No/Particulars/Qty), letterhead, company/branch/person identity lines, date and page numbers. Output ONLY the numbered item lines: NO heading, NO count/highest-serial/verification/rows commentary, NO 'Quantity:' labels, NO Note:/Summary:/prose, NO markdown/bullets, [unclear] only inline.\n\nDraft transcription:\n" + draft;
}
// gemini-2.5-flash / -flash-lite return 404 "no longer available to new
// users" for Deepika's new key (banner, 2027-01-01). Current GA model ID
// per Google docs: gemini-3.5-flash-lite (image input, GenerateContent).
const GEMINI_VISION_MODEL_DEFAULT = "gemini-3.5-flash-lite";
const GEMINI_VISION_FALLBACK_DEFAULT = "gemini-3.6-flash";
async function runGeminiVision(env, dataUrl, prompt, timeoutMs = 45000, modelOverride = "") {
  const model = modelOverride || env.GEMINI_VISION_MODEL || GEMINI_VISION_MODEL_DEFAULT;
  const m = String(dataUrl).match(/^data:([^;]+);base64,(.*)$/s);
  if (!m) throw new Error("gemini vision: bad image data");
  const mime = /^image\/(jpeg|png|webp|heic|heif)$/i.test(m[1]) ? m[1].toLowerCase() : "image/jpeg";
  let res;
  try {
    res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY },
      // Canonical REST shape per ai.google.dev: role + inlineData/mimeType,
      // thinkingConfig nested in generationConfig.
      body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }, { inlineData: { mimeType: mime, data: m[2] } }] }], generationConfig: { temperature: 0, maxOutputTokens: 8192, thinkingConfig: { thinkingBudget: 1024 } } }),
      signal: AbortSignal.timeout(timeoutMs)
    });
  } catch (e) {
    throw new Error("gemini vision " + model + " request failed: " + String(e && (e.name + " " + e.message) || e).slice(0, 160));
  }
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error("gemini vision " + model + " HTTP " + res.status + (j?.error?.status ? " " + j.error.status : "") + ": " + String(j?.error?.message || "no error message").slice(0, 200));
  const text = cleanOrderText((j?.candidates?.[0]?.content?.parts || []).filter(x => !x.thought).map(x => x.text || "").join("\n"), true);
  if (!text) throw new Error("gemini vision " + model + " returned no text (finish=" + (j?.candidates?.[0]?.finishReason || j?.promptFeedback?.blockReason || "?") + ")");
  return { text, model: "gemini:" + model };
}
async function runGeminiVisionChain(env, dataUrl, prompt, timeoutMs = 45000) {
  let first;
  try { first = await runGeminiVision(env, dataUrl, prompt, timeoutMs); }
  catch (e1) {
    // One retry on the lighter model (separate free-tier quota bucket)
    // before giving up to Cloudflare; both reasons are surfaced.
    const lite = env.GEMINI_VISION_FALLBACK_MODEL || GEMINI_VISION_FALLBACK_DEFAULT;
    try {
      const r = await runGeminiVision(env, dataUrl, prompt, timeoutMs, lite);
      r.fallback_reason = "Gemini primary failed (" + String(e1.message || e1).slice(0, 200) + "); read by " + lite;
      try { await sysEvent(env, "warn", "ocr_failed", r.fallback_reason); } catch (_) {}
      first = r;
    } catch (e2) {
      throw new Error(String(e1.message || e1).slice(0, 200) + " | lite retry: " + String(e2.message || e2).slice(0, 200));
    }
  }
  let text = first.text, model = first.model;
  try {
    const verified = await runGeminiVision(env, dataUrl, visionVerifyPrompt(first.text), timeoutMs, first.model.replace(/^gemini:/,''));
    if (verified.text) { text = unionTranscriptions(first.text, verified.text); model += " + verify:" + verified.model; }
  } catch (e) {
    try { await sysEvent(env, "warn", "ocr_failed", "gemini verify pass: " + String(e && e.message || e).slice(0, 120) + "; using first-pass reading, staff must check photo"); } catch (_) {}
  }
  // Deterministic gap check: numbered list with missing serials gets one
  // focused recovery pass for exactly those rows, merged by serial.
  const missing = missingSerials(text);
  if (missing.length) {
    try {
      const rec = await runGeminiVision(env, dataUrl,
        "This wholesale order photo is a numbered list. Rows " + missing.join(", ") + " were missed in transcription. Look at the photo again, find ONLY row(s) " + missing.join(", ") + " by their serial numbers, and output each as 'N. item quantity unit' exactly as written, quantity/unit on the same line. If a row truly does not exist in the photo, output nothing for it. No heading, no prose, no other rows.\n\nRows already read:\n" + text, timeoutMs);
      if (rec.text) { text = unionTranscriptions(text, rec.text); model += " + recover:" + missing.join(","); }
    } catch (e) {
      try { await sysEvent(env, "warn", "ocr_failed", "gemini missing-row recovery (" + missing.join(",") + "): " + String(e && e.message || e).slice(0, 120) + "; staff must check photo"); } catch (_) {}
    }
  }
  return { text, error: "", model, missing_serials: missingSerials(text), fallback_reason: first.fallback_reason || "" };
}
async function runVisionChain(env, dataUrl, prompt, timeoutMs = 35000) {
  let geminiError = "";
  if (env.GEMINI_API_KEY) {
    try { return await runGeminiVisionChain(env, dataUrl, prompt, Math.max(timeoutMs, 45000)); }
    catch (e) {
      geminiError = String(e && e.message || e).slice(0, 320);
      try { await sysEvent(env, "warn", "ocr_failed", "gemini vision: " + geminiError + "; falling back to Cloudflare vision chain / staff must check photo"); } catch (_) {}
      if (!env.AI) return { text: "", error: "Gemini image reading failed (" + geminiError + ") and Cloudflare AI not configured", model: "", fallback_reason: geminiError };
    }
  }
  const fbReason = geminiError ? "Gemini failed (" + geminiError + ") — Cloudflare fallback used, check photo carefully" : "";
  const errors = []; let first = null;
  for (const model of VISION_MODELS) {
    try {
      const text = cleanOrderText(visionText(await runVisionModel(env, model, dataUrl, prompt, timeoutMs)), true);
      if (!text) throw new Error("returned no text");
      first = { text, model }; break;
    } catch (e) {
      const msg = model.split("/").pop() + ": " + String(e && e.message || e).slice(0, 120);
      errors.push(msg);
      try { await sysEvent(env, "warn", "ocr_failed", msg + "; trying next vision model / staff must check photo"); } catch (_) {}
    }
  }
  if (!first) return { text: "", error: "Image reading failed on all vision models (" + errors.join("; ") + ")", model: "" };
  // Pass 2: a different model checks the transcript against the photo.
  const verifier = VISION_MODELS.find(m => m !== first.model);
  const verifyPrompt = visionVerifyPrompt(first.text);
  try {
    const verified = cleanOrderText(visionText(await runVisionModel(env, verifier, dataUrl, verifyPrompt, timeoutMs)), true);
    if (verified) return { text: unionTranscriptions(first.text, verified), error: "", model: first.model + " + verify:" + verifier, missing_serials: missingSerials(unionTranscriptions(first.text, verified)), fallback_reason: fbReason };
  } catch (e) {
    try { await sysEvent(env, "warn", "ocr_failed", "verify pass " + verifier.split("/").pop() + ": " + String(e && e.message || e).slice(0, 120) + "; using first-pass reading, staff must check photo"); } catch (_) {}
  }
  return { text: first.text, error: "", model: first.model, missing_serials: missingSerials(first.text), fallback_reason: fbReason };
}
async function ocrImageDetailed(env, message) {
  const media = message.image || message.document || {};
  const fail = async msg => { await sysEvent(env,"warn","ocr_failed",msg+"; staff must check photo"); return { text:"", error:msg }; };
  if (!media.id) return fail("Image message had no media id");
  if (!env.AI && !env.GEMINI_API_KEY) return fail("AI vision not configured");
  if (!env.WHATSAPP_TOKEN) return fail("WhatsApp token missing for media download");
  try {
    const metaRes = await fetch(`https://graph.facebook.com/v21.0/${media.id}`, {headers:{Authorization:`Bearer ${env.WHATSAPP_TOKEN}`}, signal: AbortSignal.timeout(10000)});
    const meta = await metaRes.json().catch(()=>({}));
    if (!metaRes.ok || !meta.url) return fail("Meta media lookup failed ("+metaRes.status+")");
    const fileRes = await fetch(meta.url, {headers:{Authorization:`Bearer ${env.WHATSAPP_TOKEN}`}, signal: AbortSignal.timeout(20000)});
    if (!fileRes.ok) return fail("Media download failed ("+fileRes.status+")");
    const buf = await fileRes.arrayBuffer();
    const mime = (fileRes.headers.get("content-type") || meta.mime_type || "image/jpeg").split(";")[0];
    const dataUrl = "data:" + mime + ";base64," + bytesToBase64(new Uint8Array(buf));
    const prompt = VISION_PROMPT;
    const { text, error, model, missing_serials, fallback_reason } = await runVisionChain(env, dataUrl, prompt);
    if (!text) return fail(error || "Vision models returned no text");
    // Success is logged too: without this, Gemini-vs-fallback was
    // indistinguishable in System events (2027-01-01 diagnosis gap).
    try { await sysEvent(env, "info", "ocr_read", "Photo read by " + (model || "?") + ": " + text.split(/\n+/).filter(Boolean).length + " lines" + (missing_serials && missing_serials.length ? "; STILL MISSING serial(s) " + missing_serials.join(",") + " - staff must check photo" : "; no serial gaps")); } catch (_) {}
    return { text, error:"", model, missing_serials: missing_serials || [], fallback_reason: fallback_reason || "" };
  } catch(e) { return fail("Image reading failed: "+String(e&&e.message||e).slice(0,150)); }
}
async function ocrImage(env, message) { return (await ocrImageDetailed(env, message)).text; }
async function autoReply(env, message, body, inboxId) {
  if (message.type === "image" || message.type === "document") {
    const caption = (message.image || message.document || {}).caption || "";
    const ocr = (await ocrImageDetailed(env, message)).text;
    if (ocr) {
      body = combineCaptionOcr(caption, ocr);
      // Store the reading in the inbox so Order Review converts the image order,
      // not only the automated reply. One write, on the webhook path.
      if (inboxId) { try { await env.DB.prepare("UPDATE inbox SET body=? WHERE id=?").bind("[image order] " + body, inboxId).run(); } catch(e) {} }
    } else if (caption) {
      body = caption;
      if (inboxId) { try { await env.DB.prepare("UPDATE inbox SET body=? WHERE id=?").bind("[image with caption — image reading failed, check photo] " + caption, inboxId).run(); } catch(e) {} }
    } else {
      if (inboxId) { try { await env.DB.prepare("UPDATE inbox SET body=? WHERE id=?").bind("[image received — image reading failed, check photo]", inboxId).run(); } catch(e) {} }
      return; // never parse/confirm a placeholder as if it were the order
    }
  }
  try {
    const sender = message.from; if (!sender) return;
    let cust = await env.DB.prepare("SELECT * FROM sender_codes WHERE sender=?").bind(sender).first();
    if (!cust) {
      const count = await env.DB.prepare("SELECT COUNT(*) AS n FROM sender_codes").first();
      const code = "CUST-" + String((count?.n || 0) + 1).padStart(3, "0");
      await env.DB.prepare("INSERT OR IGNORE INTO sender_codes(sender,code) VALUES(?,?)").bind(sender, code).run();
      cust = await env.DB.prepare("SELECT * FROM sender_codes WHERE sender=?").bind(sender).first();
    }
    if (!["text","image","document"].includes(message.type)) return;
    if (!cust.label) {
      if (!cust.asked_company) {
        await sendWhatsApp(env, sender, "Namaste, welcome to Sangam Marketing Services. Before we process your order, please share: 1) Your company name 2) Branch 3) Name of the person ordering. We will remember this number for your company.");
        await env.DB.prepare("UPDATE sender_codes SET asked_company=1 WHERE sender=?").bind(sender).run();
      } else {
        // try to capture company from reply: first line = company, second = branch/person
        const parts = body.split(/[\n,;]+/).map(s=>s.trim().replace(/^(company name|branch|name|my name)\s*:\s*/i,'')).filter(Boolean);
        if (parts.length && !/\d+\s*(kg|pkt|box|case|nos|ream)/i.test(body)) {
          await env.DB.prepare("UPDATE sender_codes SET label=?, branch=?, person=? WHERE sender=?").bind(parts[0].slice(0,120), (parts[1]||"").slice(0,80), (parts[2]||"").slice(0,80), sender).run();
          await sendWhatsApp(env, sender, `Thank you. We have saved this number for ${parts[0]}${parts[1] ? " - " + parts[1] : ""}. Please send your order and we will confirm it here.`);
          return;
        }
      }
      return;
    }
    if (/^(yes|y|ok|okay|correct|confirmed|confirm)\b/i.test(body.trim())) {
      const pend = await env.DB.prepare("SELECT * FROM pending_confirmations WHERE sender=?").bind(sender).first();
      if (pend) {
        const plines = JSON.parse(pend.lines_json||"[]");
        await saveBrandPrefs(env, cust.code, plines);
        try{ await env.DB.prepare("UPDATE orders SET workflow_status='Confirmed', status='Confirmed', updated_at=CURRENT_TIMESTAMP WHERE id=(SELECT id FROM orders WHERE customer_code=? AND COALESCE(workflow_status,'New') NOT IN ('Billed','Delivered','Cancelled') ORDER BY id DESC LIMIT 1)").bind(cust.code).run(); }catch(e){}
        await env.DB.prepare("DELETE FROM pending_confirmations WHERE sender=?").bind(sender).run();
        await audit(env,"customer_confirmed_order","customer",cust.code,cust.code,"Customer replied YES; brands remembered");
        await sendWhatsApp(env, sender, "Thank you, your order is confirmed. We have remembered your usual brands for next time.");
        return;
      }
    }
    const lines = addPackInfo(await fillRememberedBrands(env, cust.code, await parseOrderAI(env, body)));
    if (!lines.length) return;
    const matched = lines.filter(l => l.item !== "Unmatched item");
    const unmatched = lines.filter(l => l.item === "Unmatched item");
    const cleanCo = String(cust.label||"").replace(/^(company name|company|branch|name)\s*:\s*/i,"").split(/\s*-?\s*branch\s*:/i)[0].trim(); let text = `Namaste ${cleanCo}, Sangam Marketing Services received your order:`;
    for (const l of matched) text += `\n- ${l.item}${l.subcategory ? " (" + l.subcategory + ")" : ""} x ${l.qty ?? "?"} ${l.unit}${l.pack_info ? " ("+l.pack_info+")" : ""}${l.question ? " — please confirm: " + l.question : ""}`;
    if (unmatched.length) text += `\n\nWe could not match: ${unmatched.map(l=>l.customer_text).join(", ")}. We will check this item and reply again shortly.`;
    text += "\n\nIs this correct? Please reply YES or tell us any correction.";
    try{ await env.DB.prepare("INSERT INTO pending_confirmations(sender,customer_code,lines_json) VALUES(?,?,?) ON CONFLICT(sender) DO UPDATE SET customer_code=excluded.customer_code,lines_json=excluded.lines_json,created_at=CURRENT_TIMESTAMP").bind(sender,cust.code,JSON.stringify(matched)).run(); }catch(e){}
    await sendWhatsApp(env, sender, text);
  } catch(e) { await sysEvent(env,"error","auto_reply_failed","Automated reply failed: "+String(e&&e.message||e).slice(0,200)); }
}

const OWN_ITEMS=[["Chettiar Tissue Roll","Chettiar (Our Brand)","Tissue","nos"],["Chettiar Tissue Napkin","Chettiar (Our Brand)","Tissue","pkt"],["Chettiar C-Fold Tissue","Chettiar (Our Brand)","Tissue","box"],["Chettiar Tape","Chettiar (Our Brand)","Tapes","nos"],["Chettiar Notebook","Chettiar (Our Brand)","Notebooks","nos"],["Chettiar Spring File","Chettiar (Our Brand)","Files","nos"]];
// Explicit guarded seeding ONLY (POST /api/admin/seed-catalogue). Never call from a GET/poll:
// a read path that inserts burned the D1 daily write limit on 2026-12-31.
async function seedCatalogue(env) {
  const existing = new Set(((await env.DB.prepare("SELECT name FROM catalogue_items").all()).results || []).map(r => String(r.name).toLowerCase()));
  const wanted = [
    ...TALLY_ITEMS.map(o => [o[0], "Tally Catalogue", o[2] ? "HSN " + o[2] : "", o[1]]),
    ...OWN_ITEMS
  ];
  const missing = wanted.filter(o => !existing.has(String(o[0]).toLowerCase()));
  const stmts = missing.map(o => env.DB.prepare("INSERT OR IGNORE INTO catalogue_items(name,category,subcategory,unit,aliases) VALUES(?,?,?,?,?)").bind(o[0], o[1], o[2], o[3], String(o[0]).toLowerCase()));
  for (let i = 0; i < stmts.length; i += 50) await env.DB.batch(stmts.slice(i, i + 50));
  const total = (await env.DB.prepare("SELECT COUNT(*) AS n FROM catalogue_items").first())?.n ?? null;
  await audit(env, "catalogue_seeded", "catalogue", "", "", "inserted " + missing.length + " missing of " + wanted.length + " seed items; total now " + total);
  return { inserted: missing.length, already_present: wanted.length - missing.length, seed_items: wanted.length, catalogue_total: total };
}
let tablesReady = null;
async function ensureTables(env) {
  if (tablesReady) return tablesReady;
  tablesReady = (async () => {
  await env.DB.batch([
    env.DB.prepare("CREATE TABLE IF NOT EXISTS inbox (id INTEGER PRIMARY KEY AUTOINCREMENT, message_id TEXT UNIQUE, kind TEXT, body TEXT, raw_json TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS customer_rates (customer_code TEXT, item TEXT, unit TEXT, default_rate REAL, last_rate REAL, updated_at TEXT DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(customer_code,item,unit))"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS rate_history (id INTEGER PRIMARY KEY AUTOINCREMENT, customer_code TEXT, item TEXT, unit TEXT, old_rate REAL, new_rate REAL, stored_as_default INTEGER, created_at TEXT DEFAULT CURRENT_TIMESTAMP)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS catalogue_items (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT UNIQUE, category TEXT, subcategory TEXT, unit TEXT, aliases TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS sender_codes (sender TEXT PRIMARY KEY, code TEXT UNIQUE, created_at TEXT DEFAULT CURRENT_TIMESTAMP)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS orders (id INTEGER PRIMARY KEY AUTOINCREMENT, customer_code TEXT, raw_text TEXT, lines_json TEXT, status TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS audit_log (id INTEGER PRIMARY KEY AUTOINCREMENT, action TEXT, entity TEXT, entity_id TEXT, customer_code TEXT, details TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS customer_brand_prefs (customer_code TEXT, item TEXT, subcategory TEXT, confirmed_at TEXT DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(customer_code,item))"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS pending_confirmations (sender TEXT PRIMARY KEY, customer_code TEXT, lines_json TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS system_events (id INTEGER PRIMARY KEY AUTOINCREMENT, level TEXT, kind TEXT, message TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS chat_messages (id INTEGER PRIMARY KEY AUTOINCREMENT, customer_code TEXT, direction TEXT DEFAULT 'out', kind TEXT, body TEXT, wa_message_id TEXT UNIQUE, delivery_status TEXT, source TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP)")
  ]);
  for (const sql of [
    "ALTER TABLE sender_codes ADD COLUMN label TEXT",
    "ALTER TABLE sender_codes ADD COLUMN branch TEXT",
    "ALTER TABLE sender_codes ADD COLUMN person TEXT",
    "ALTER TABLE sender_codes ADD COLUMN asked_company INTEGER DEFAULT 0",
    "ALTER TABLE orders ADD COLUMN workflow_status TEXT DEFAULT 'New'",
    "ALTER TABLE orders ADD COLUMN payment_status TEXT DEFAULT 'Unpaid'",
    "ALTER TABLE orders ADD COLUMN updated_at TEXT",
    "ALTER TABLE orders ADD COLUMN last_inbox_id INTEGER DEFAULT 0",
    "ALTER TABLE sender_codes ADD COLUMN last_read_inbox_id INTEGER DEFAULT 0"
  ]) { try { await env.DB.prepare(sql).run(); } catch(e) {} }
  })();
  return tablesReady;
}
async function audit(env, action, entity, entityId, customerCode, details) {
  try { await env.DB.prepare("INSERT INTO audit_log(action,entity,entity_id,customer_code,details) VALUES(?,?,?,?,?)").bind(action, entity||"", String(entityId??""), customerCode||"", String(details||"").slice(0,500)).run(); } catch(e) {}
}
async function sysEvent(env, level, kind, message) {
  try { await ensureTables(env); await env.DB.prepare("INSERT INTO system_events(level,kind,message) VALUES(?,?,?)").bind(level, kind, String(message||"").slice(0,500)).run(); } catch(e) {}
}
function timingSafeEqual(a, b) {
  a = String(a||""); b = String(b||""); if (a.length !== b.length) return false;
  let diff = 0; for (let i=0;i<a.length;i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i); return diff === 0;
}
async function hmacHex(secret, data) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), {name:"HMAC",hash:"SHA-256"}, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(data));
  return [...new Uint8Array(sig)].map(x=>x.toString(16).padStart(2,"0")).join("");
}
const SESSION_HOURS = 12;
async function makeSession(env) {
  const exp = Math.floor(Date.now()/1000) + SESSION_HOURS*3600;
  return { token: exp + "." + await hmacHex(env.DASHBOARD_KEY, "sangam-session:"+exp), expires_at: new Date(exp*1000).toISOString(), session_hours: SESSION_HOURS };
}
async function verifySession(env, token) {
  const [exp, sig] = String(token||"").split(".");
  if (!exp || !sig || Number(exp) < Math.floor(Date.now()/1000)) return false;
  return timingSafeEqual(sig, await hmacHex(env.DASHBOARD_KEY, "sangam-session:"+exp));
}
async function authorised(request, env) {
  if (!env.DASHBOARD_KEY) return false;
  if (timingSafeEqual(request.headers.get("x-dashboard-key"), env.DASHBOARD_KEY)) return true;
  const auth = request.headers.get("authorization") || "";
  return auth.startsWith("Bearer ") && await verifySession(env, auth.slice(7));
}
async function verifyMetaSignature(request, env, rawBody) {
  if (!env.META_APP_SECRET) return "not_configured";
  const header = request.headers.get("x-hub-signature-256") || "";
  if (!header.startsWith("sha256=")) return "invalid";
  const expected = await hmacHex(env.META_APP_SECRET, rawBody);
  return timingSafeEqual(header.slice(7), expected) ? "valid" : "invalid";
}

const DASHBOARD = `<!doctype html><html><head><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Sangam Order Desk</title><style>
*{box-sizing:border-box}body{font-family:Segoe UI,Arial,sans-serif;margin:0;color:#16283f;background:#eef2f7;display:flex;min-height:100vh}
aside{width:230px;background:#12263f;color:#fff;padding:22px 16px;position:sticky;top:0;height:100vh}aside h1{font-size:21px;margin:0 0 4px}aside p{opacity:.75;font-size:13px;margin:0 0 24px}
aside button{display:flex;justify-content:space-between;align-items:center;width:100%;background:none;border:0;color:#dbe7f5;padding:12px 14px;border-radius:10px;font-size:15px;cursor:pointer;text-align:left;margin:4px 0}
aside button.active{background:#2e75b6;color:#fff;font-weight:600}.badge{background:#e5484d;color:#fff;border-radius:12px;padding:1px 8px;font-size:12px;font-weight:700}
main{flex:1;padding:24px;max-width:1150px}h2{margin:0 0 14px}.card{background:#fff;border-radius:14px;padding:18px;margin:0 0 14px;box-shadow:0 1px 4px rgba(18,38,63,.08)}
section{display:none}section.active{display:block}.scroll{max-height:62vh;overflow:auto}
button.act{background:#2e75b6;color:#fff;border:0;padding:10px 16px;border-radius:9px;margin:4px;cursor:pointer;font-size:14px}button.ghost{background:#dce9f7;color:#17365d}
input,select,textarea{padding:9px;border:1px solid #b9c9dc;border-radius:8px;font-size:14px}textarea{width:100%;height:90px}
table{border-collapse:collapse;width:100%}td,th{border-bottom:1px solid #e1eaf4;padding:9px;text-align:left;vertical-align:top}th{color:#5a718c;font-size:13px;text-transform:uppercase}
.warn{background:#fff7e0}.order{border-left:5px solid #2e75b6}.order.new{border-left-color:#e5484d}.meta{color:#5a718c;font-size:13px}
.pill{display:inline-block;background:#e3eef9;color:#17365d;border-radius:12px;padding:2px 10px;font-size:12px;font-weight:600;margin-right:6px}
.subtabs button{background:#dce9f7;border:0;padding:9px 15px;border-radius:18px;cursor:pointer;font-weight:600;color:#17365d;margin-right:6px}.subtabs button.active{background:#2e75b6;color:#fff}
.toast{position:fixed;right:20px;bottom:20px;background:#12263f;color:#fff;padding:14px 18px;border-radius:12px;box-shadow:0 6px 20px rgba(0,0,0,.25);display:none;max-width:340px}
@media(max-width:760px){body{flex-direction:column}aside{width:100%;height:auto;position:static}main{padding:14px}}
</style></head><body>
<aside><h1>Sangam Order Desk</h1><p>WhatsApp orders, made simple</p>
<button id=nav-queue class=active onclick="show('queue')">New Orders <span class=badge id=newBadge style="display:none">0</span></button>
<button id=nav-orders onclick="show('orders')">All Orders</button>
<button id=nav-review onclick="show('review')">Order Review</button>
<button id=nav-catalogue onclick="show('catalogue')">Catalogue</button>
<button id=nav-status onclick="show('status')">Delivery Status</button>
</aside>
<main>
<div id=loginCard class=card style="max-width:420px;margin:60px auto;text-align:center"><h2>Sangam Order Desk</h2><p class=meta>Login to see customer orders</p><input id=key type=password placeholder="Password" style="width:100%" onkeydown="if(event.key===String.fromCharCode(69)+String.fromCharCode(110)+String.fromCharCode(116)+String.fromCharCode(101)+String.fromCharCode(114))saveKey()"><br><br><button class=act style="width:100%" onclick="saveKey()">Login</button><p id=msg class=meta></p></div>
<div id=appBar class=card style="display:none"><b>Sangam Marketing Services</b> <span class=meta id=msg2></span> <button class="act ghost" onclick="enableNotifications()">Enable desktop notifications</button> <button class="act ghost" onclick="logout()">Logout</button></div>

<section id=sec-queue class=active><h2>New Orders</h2><p class=meta>Customers who messaged and are waiting. Click Open to review their order.</p><div id=queue>Unlock to load.</div></section>

<section id=sec-orders><h2>All Orders</h2><div class=subtabs id=orderFilters></div><button class=act onclick="loadOrders()">Refresh</button><div id=orders></div></section>

<section id=sec-review><h2>Order Review</h2><div class=card>
<label>Customer code <input id=customer value=CUST-001></label> <span id=openOrderNote class=meta></span>
<textarea id=raw placeholder="Customer order text appears here"></textarea><br>
<button class=act onclick="parseOrder()">Read order</button><button class=act onclick="saveOrder()">Save order</button>
<button class=act ghost onclick="window.print()">Print bill draft</button><button class=act ghost onclick="tallyXml()">Download Tally XML</button>
<button class=act onclick="sendConfirmation()">Send confirmation</button><button class=act ghost onclick="sendTemplate()">Send template (after 24h)</button>
<div id=out></div></div></section>

<section id=sec-catalogue><h2>Catalogue</h2><div class=card>
<input id=newName placeholder="Item name"> <input id=newCat placeholder="Category"> <input id=newSub placeholder="Subcategory"> <input id=newUnit placeholder="Unit" style="width:80px"> <input id=newAliases placeholder="Customer spellings, comma separated" style="width:240px">
<button class=act onclick="addItem()">Add item</button>
<p><input id=search placeholder="Search catalogue" oninput="loadItems()" style="width:280px"></p><div id=items class=scroll></div></div></section>

<section id=sec-status><h2>Delivery Status</h2><div class=card><button class=act onclick="loadInbox()">Refresh</button><div id=statusList class=scroll></div></div></section>
</main><div class=toast id=toast></div>
<script>
let lines=[],inboxRows=[],customerLabels={},selectedInboxId=null,lastSeenId=parseInt(localStorage.getItem('sangamLastSeen')||'0'),openOrders={};
key.value=localStorage.getItem('sangamKey')||'';
function headers(){return{'Content-Type':'application/json','x-dashboard-key':key.value}}
function show(n){document.querySelectorAll('section').forEach(s=>s.classList.remove('active'));document.getElementById('sec-'+n).classList.add('active');document.querySelectorAll('aside button').forEach(b=>b.classList.remove('active'));document.getElementById('nav-'+n).classList.add('active')}
function ist(t){return new Date(t.replace(' ','T')+'Z').toLocaleString('en-IN',{timeZone:'Asia/Kolkata',day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'})+' IST'}
function saveKey(){localStorage.setItem('sangamKey',key.value);loadInbox().then(ok=>{if(ok){document.getElementById('loginCard').style.display='none';document.getElementById('appBar').style.display='block';loadOrders();loadItems();setInterval(loadInbox,15000);if('Notification' in window&&Notification.permission==='default'&&!localStorage.getItem('sangamNotifAsked')){localStorage.setItem('sangamNotifAsked','1');Notification.requestPermission()}}})}
function logout(){localStorage.removeItem('sangamKey');location.reload()}
async function enableNotifications(){if(!('Notification' in window)){alert('This browser does not support notifications');return}let p=await Notification.requestPermission();alert(p==='granted'?'Desktop notifications ON. New orders will pop up.':'Notifications not allowed. Please allow them in browser settings.')}
async function loadInbox(){let r=await fetch('/api/inbox',{headers:headers()});if(!r.ok){msg.textContent='Wrong password';return false}inboxRows=await r.json();inboxRows.forEach(x=>{if(x.customer_code&&x.customer_label)customerLabels[x.customer_code]=x.customer_label+(x.customer_branch?' — '+x.customer_branch:'')});renderQueue();renderStatus();checkNew();return true}
function checkNew(){let fresh=inboxRows.filter(x=>x.kind!=='status'&&x.id>lastSeenId);let b=document.getElementById('newBadge');if(fresh.length){b.style.display='inline';b.textContent=fresh.length;let t=document.getElementById('toast');t.style.display='block';t.textContent='New order message from '+(fresh[0].customer_code||'customer')+' (number ending '+(fresh[0].sender_last4||'')+')';setTimeout(()=>t.style.display='none',8000);if('Notification' in window&&Notification.permission==='granted')new Notification('New Sangam order',{body:'Message from '+(fresh[0].customer_code||'customer')+' - open Order Desk to review'})}else b.style.display='none'}
function markSeen(){let max=Math.max(0,...inboxRows.map(x=>x.id));lastSeenId=max;localStorage.setItem('sangamLastSeen',String(max));document.getElementById('newBadge').style.display='none'}
async function addUnmatched(el){let name=prompt('Add to catalogue as item name:',el.dataset.text);if(!name)return;let cat=prompt('Category:','Office Stationery')||'';let unit=prompt('Unit (nos/pkt/box/case/kg):','nos')||'nos';let r=await fetch('/api/items',{method:'POST',headers:headers(),body:JSON.stringify({name,category:cat,subcategory:'',unit,aliases:el.dataset.text})});alert(r.ok?'Added to catalogue: '+name:'Could not add')}
function renderQueue(){let by={};inboxRows.filter(x=>x.kind!=='status').forEach(x=>{let c=x.customer_code||'Unknown';(by[c]=by[c]||[]).push(x)});
queue.innerHTML=Object.entries(by).map(([code,rows])=>{let latest=rows[0];let open=openOrders[code];
return '<div class="card order '+(latest.id>lastSeenId?'new':'')+'"><b>'+(customerLabels[code]||code)+'</b> <span class=meta>'+code+'</span> <button class="act ghost" data-code="'+code+'" onclick="editLabel(this)">Set company name</button> <span class=meta>number ending '+(latest.sender_last4||'')+' · '+ist(latest.created_at)+'</span>'+(latest.id>lastSeenId?' <span class=badge>NEW</span>':'')+(open?' <span class=pill>Open order #'+open.id+' · '+open.workflow_status+'</span>':'')+'<p>'+rows.slice(0,4).map(x=>x.body.replace(/</g,'&lt;')).join('<br>')+'</p><button class=act data-code="'+code+'" onclick="openCustomer(this)">Open order</button>'+rows.filter(x=>x.kind==='image'||x.kind==='document').map(x=>'<button class="act ghost" data-id="'+x.id+'" onclick="viewMedia(this)">View photo</button><button class="act ghost" data-id="'+x.id+'" data-code="'+code+'" onclick="rereadPhoto(this)">Re-read photo</button>').join('')+rows.filter(x=>x.kind==='audio'||x.kind==='voice').map(x=>'<button class="act ghost" data-id="'+x.id+'" onclick="transcribe(this)">Transcribe voice</button>').join('')+'</div>'}).join('')||'No customer messages yet'}
async function editLabel(el){let code=el.dataset.code;let name=prompt('Company name for '+code,'');if(name===null)return;let branch=prompt('Branch (optional)','')||'';await saveCompanyData(code,name,branch)}
async function saveCompany(el){let code=el.dataset.code;let name=document.getElementById('co-'+code).value.trim();let branch=document.getElementById('br-'+code).value.trim();if(!name){alert('Enter company name');return}await saveCompanyData(code,name,branch)}
async function saveCompanyData(code,name,branch){let r=await fetch('/api/customers',{method:'PATCH',headers:headers(),body:JSON.stringify({code,label:name,branch})});if(!r.ok){alert('Could not save');return}customerLabels[code]=name+(branch?' — '+branch:'');renderQueue();loadOrders();alert('Saved. This number is now remembered as '+customerLabels[code])}
async function askCompany(el){let text='Namaste, thank you for your order to Sangam Marketing Services. Please confirm your company name and branch so we can process it correctly.';if(!confirm('Send this WhatsApp message? '+text))return;let r=await fetch('/api/reply',{method:'POST',headers:headers(),body:JSON.stringify({inbox_id:el.dataset.id,text})});alert(await r.text())}
async function openCustomer(el){await loadOrders();let code=el.dataset.code;let rows=inboxRows.filter(x=>x.customer_code===code&&x.kind!=='status');customer.value=code;selectedInboxId=rows[0]?.id;document.getElementById('openOrderNote').dataset.label=customerLabels[code]||code;
let open=openOrders[code];let note=document.getElementById('openOrderNote');
if(open&&!['Billed','Delivered','Cancelled'].includes(open.workflow_status))note.textContent='This customer has open order #'+open.id+' ('+open.workflow_status+'). New items will be added to it when you save.';
else note.textContent='No open order for this customer. This will be a new order.';
let since=open?0:0;let fresh=rows.filter(x=>x.kind==='text'&&x.id>(window._processedMax?.[code]||0));if(!fresh.length)fresh=rows.filter(x=>x.kind==='text').slice(0,1);raw.value=fresh.map(x=>x.body).reverse().join(String.fromCharCode(10));selectedInboxId=fresh[0]?.id||rows[0]?.id;markSeen();show('review');parseOrder()}
function renderStatus(){statusList.innerHTML=inboxRows.filter(x=>x.kind==='status').map(x=>'<p><b>'+ist(x.created_at)+'</b> '+x.body.replace(/</g,'&lt;')+'</p>').join('')||'No delivery updates yet'}
async function parseOrder(){let r=await fetch('/api/parse',{method:'POST',headers:headers(),body:JSON.stringify({customer:customer.value,text:raw.value})});lines=await r.json();render()}
function render(){out.innerHTML='<table><tr><th>Item</th><th>Qty</th><th>Unit</th><th>Previous rate</th><th>Billing rate</th><th>Status</th></tr>'+lines.map((l,i)=>'<tr class="'+(l.status.includes('Needs')?'warn':'')+'"><td><b>'+l.item+'</b><br><span class=meta>'+l.customer_text+'</span></td><td><input style="width:70px" value="'+(l.qty??'')+'" onchange="lines['+i+'].qty=parseFloat(this.value);render()"></td><td><select onchange="lines['+i+'].unit=this.value">'+['nos','pkt','box','case','bundle','bottle','kg','ream','roll','can'].map(u=>'<option '+(u===l.unit?'selected':'')+'>'+u+'</option>').join('')+'</select></td><td>'+(l.previous_rate??'—')+'</td><td><input style="width:90px" value="'+(l.rate??'')+'" onchange="rateChanged('+i+',this.value)"></td><td>'+l.status+'<br><span class=meta>'+(l.question||'')+'</span></td></tr>').join('')+'</table>'+billSummary()}
function billSummary(){let sub=lines.reduce((s,l)=>s+(parseFloat(l.qty)||0)*(parseFloat(l.rate)||0),0);let gst=parseFloat(document.getElementById('gstPct')?.value||18);let tax=sub*gst/100;return '<div class=card><h3>GST bill draft</h3><label>GST % <input id=gstPct type=number value='+gst+' onchange=render() style="width:70px"></label><p>Subtotal Rs '+sub.toFixed(2)+' · CGST Rs '+(tax/2).toFixed(2)+' · SGST Rs '+(tax/2).toFixed(2)+'<br><b>Grand total Rs '+(sub+tax).toFixed(2)+'</b></p><p class=meta>Draft only. Confirm GST per item in Tally.</p></div>'}
function rateChanged(i,v){let n=parseFloat(v),old=lines[i].previous_rate;lines[i].rate=n;lines[i].store_default=false;if(old!=null&&n!==old)lines[i].store_default=confirm('Price changed. Store this updated price as the default for this customer?');render()}
async function saveOrder(){let r=await fetch('/api/orders',{method:'POST',headers:headers(),body:JSON.stringify({customer:customer.value,text:raw.value,lines,inbox_id:selectedInboxId})});alert(await r.text());loadOrders();loadInbox()}
async function sendConfirmation(){if(!selectedInboxId){alert('Open the customer from New Orders first');return}if(!lines.length){alert('Read the order first');return}let nl=String.fromCharCode(10);let summary='Namaste, Sangam Marketing Services received your order:'+nl+lines.map(l=>'- '+l.item+' x '+(l.qty??'?')+' '+l.unit).join(nl)+nl+'Please confirm this is correct.';if(!confirm('Send this exact WhatsApp message?'+nl+nl+summary))return;let r=await fetch('/api/reply',{method:'POST',headers:headers(),body:JSON.stringify({inbox_id:selectedInboxId,text:summary})});alert(await r.text());setTimeout(loadInbox,3000)}
async function sendTemplate(){if(!selectedInboxId){alert('Open the customer first');return}let items=lines.map(l=>l.item+' x '+(l.qty??'?')+' '+l.unit).join(', ');if(!confirm('Send approved order_confirmation template with: '+items))return;let r=await fetch('/api/reply-template',{method:'POST',headers:headers(),body:JSON.stringify({inbox_id:selectedInboxId,template:'order_confirmation',params:['Customer',items]})});alert(await r.text());setTimeout(loadInbox,3000)}
async function viewMedia(el){let w=window.open('','_blank');try{let r=await fetch('/api/media/'+el.dataset.id,{headers:headers()});if(!r.ok){if(w)w.close();alert('Photo could not load: '+(await r.text()));return}let b=await r.blob();let u=URL.createObjectURL(b);if(w)w.location=u;else window.location=u}catch(e){if(w)w.close();alert('Photo could not load. Check internet and try again.')}}
async function rereadPhoto(el){el.textContent='Reading photo...';try{let r=await fetch('/api/reread-image',{method:'POST',headers:headers(),body:JSON.stringify({inbox_id:el.dataset.id,customer:el.dataset.code,existing_text:''})});let d=await r.json().catch(()=>({}));if(!r.ok){alert(d.error||'Image reading failed — check photo');el.textContent='Re-read photo';return}raw.value=d.text;lines=d.lines||[];customer.value=el.dataset.code;show('review');render()}catch(e){alert('Image reading failed — check photo');el.textContent='Re-read photo'}}
async function transcribe(el){el.textContent='Transcribing...';let r=await fetch('/api/transcribe',{method:'POST',headers:headers(),body:JSON.stringify({inbox_id:el.dataset.id})});let d=await r.json().catch(()=>({}));if(!r.ok){alert(d.error||'failed');el.textContent='Transcribe voice';return}raw.value=d.text;show('review');parseOrder()}
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
function tallyXml(){if(!lines.length){alert('Read the order first');return}let gst=parseFloat(document.getElementById('gstPct')?.value||18);let sub=lines.reduce((s,l)=>s+(parseFloat(l.qty)||0)*(parseFloat(l.rate)||0),0);let tax=sub*gst/100;let date=new Date().toISOString().slice(0,10).replace(/-/g,'');
let items=lines.map(l=>{let amt=(parseFloat(l.qty)||0)*(parseFloat(l.rate)||0);return '<ALLINVENTORYENTRIES.LIST><STOCKITEMNAME>'+esc(l.item)+'</STOCKITEMNAME><RATE>'+(l.rate||0)+'/'+esc(l.unit||'nos')+'</RATE><AMOUNT>'+amt.toFixed(2)+'</AMOUNT><ACTUALQTY>'+(l.qty||0)+' '+esc(l.unit||'nos')+'</ACTUALQTY><BILLEDQTY>'+(l.qty||0)+' '+esc(l.unit||'nos')+'</BILLEDQTY></ALLINVENTORYENTRIES.LIST>'}).join('');
let xml='<?xml version="1.0" encoding="UTF-8"?><ENVELOPE><HEADER><TALLYREQUEST>Import Data</TALLYREQUEST></HEADER><BODY><IMPORTDATA><REQUESTDESC><REPORTNAME>Vouchers</REPORTNAME></REQUESTDESC><REQUESTDATA><TALLYMESSAGE xmlns:UDF="TallyUDF"><VOUCHER VCHTYPE="Sales" ACTION="Create"><DATE>'+date+'</DATE><VOUCHERTYPENAME>Sales</VOUCHERTYPENAME><PARTYLEDGERNAME>'+esc(customer.value)+'</PARTYLEDGERNAME><PERSISTEDVIEW>Invoice Voucher View</PERSISTEDVIEW><ISINVOICE>Yes</ISINVOICE>'+items+'<LEDGERENTRIES.LIST><LEDGERNAME>'+esc(customer.value)+'</LEDGERNAME><ISDEEMEDPOSITIVE>Yes</ISDEEMEDPOSITIVE><AMOUNT>-'+(sub+tax).toFixed(2)+'</AMOUNT></LEDGERENTRIES.LIST><LEDGERENTRIES.LIST><LEDGERNAME>Sales</LEDGERNAME><ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE><AMOUNT>'+sub.toFixed(2)+'</AMOUNT></LEDGERENTRIES.LIST><LEDGERENTRIES.LIST><LEDGERNAME>CGST</LEDGERNAME><ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE><AMOUNT>'+(tax/2).toFixed(2)+'</AMOUNT></LEDGERENTRIES.LIST><LEDGERENTRIES.LIST><LEDGERNAME>SGST</LEDGERNAME><ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE><AMOUNT>'+(tax/2).toFixed(2)+'</AMOUNT></LEDGERENTRIES.LIST></VOUCHER></TALLYMESSAGE></REQUESTDATA></IMPORTDATA></BODY></ENVELOPE>';
let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([xml],{type:'text/xml'}));a.download='sangam-tally-'+customer.value+'.xml';a.click();alert('Tally XML downloaded. Import in Tally Prime test company first: Gateway, Import, Vouchers.')}
async function setStatus(el){let body={};body[el.dataset.field]=el.value;let r=await fetch('/api/orders/'+el.dataset.id,{method:'PATCH',headers:headers(),body:JSON.stringify(body)});if(!r.ok)alert('Could not save status');loadOrders()}
async function addItem(){let r=await fetch('/api/items',{method:'POST',headers:headers(),body:JSON.stringify({name:newName.value,category:newCat.value,subcategory:newSub.value,unit:newUnit.value,aliases:newAliases.value})});alert(await r.text());loadItems(true)}
let catalogueRows=null;async function loadItems(force){if(!catalogueRows||force){let r=await fetch('/api/items',{headers:headers()});if(!r.ok)return;catalogueRows=await r.json()}let rows=catalogueRows;let q=(document.getElementById('search')?.value||'').toLowerCase();rows=rows.filter(x=>!q||(x.name+' '+x.category+' '+x.subcategory).toLowerCase().includes(q));items.innerHTML='<p><b>'+rows.length+' items</b></p>'+rows.map(x=>'<p>'+x.name+' · '+x.category+' / '+x.subcategory+' · '+x.unit+'</p>').join('')}
let orderFilter='All';
function renderOrderFilters(counts){let tabs=['All','New','Needs confirmation','Confirmed','Packing','Billed','Delivered','Cancelled','Unpaid','Paid'];orderFilters.innerHTML=tabs.map(x=>'<button class="'+(x===orderFilter?'active':'')+'" data-f="'+x+'" onclick="orderFilter=this.dataset.f;loadOrders()">'+x+(counts[x]?' ('+counts[x]+')':'')+'</button>').join('')}
function renderOrdersList(){let o=(window._allOrders||[]).filter(x=>orderFilter==='All'?true:(orderFilter==='Unpaid'||orderFilter==='Paid')?(x.payment_status||'Unpaid')===orderFilter:(x.workflow_status||'New')===orderFilter);
orders.innerHTML=o.map(x=>{let ls=[];try{ls=JSON.parse(x.lines_json||'[]')}catch(e){}let total=ls.reduce((s,l)=>s+(parseFloat(l.qty)||0)*(parseFloat(l.rate)||0),0);
return '<div class="card order" data-id="'+x.id+'" onclick="openSavedOrder(this)" style="cursor:pointer"><b>Order #'+x.id+'</b> · '+(customerLabels[x.customer_code]||x.customer_code)+' <span class=meta>'+x.customer_code+'</span>'+' <span class=meta>'+ist(x.created_at)+'</span>'+(total?' · <b>Rs '+total.toFixed(2)+'</b>':'')+' <span class=pill>'+(x.workflow_status||'New')+'</span><span class=pill>'+(x.payment_status||'Unpaid')+'</span><p>'+ls.map(l=>l.item+' x '+(l.qty??'?')+' '+l.unit).join(', ')+'</p><label>Status <select data-id="'+x.id+'" data-field="workflow_status" onclick="event.stopPropagation()" onchange="setStatus(this)">'+['New','Needs confirmation','Confirmed','Packing','Billed','Delivered','Cancelled'].map(s=>'<option '+(s===(x.workflow_status||'New')?'selected':'')+'>'+s+'</option>').join('')+'</select></label> <label>Payment <select data-id="'+x.id+'" data-field="payment_status" onclick="event.stopPropagation()" onchange="setStatus(this)">'+['Unpaid','Part paid','Paid'].map(s=>'<option '+(s===(x.payment_status||'Unpaid')?'selected':'')+'>'+s+'</option>').join('')+'</select></label> <span class=meta>Click card to open bill</span></div>'}).join('')||'No orders in this tab'}
function openSavedOrder(el){let x=(window._allOrders||[]).find(o=>String(o.id)===el.dataset.id);if(!x)return;customer.value=x.customer_code;try{lines=JSON.parse(x.lines_json||'[]')}catch(e){lines=[]}raw.value=x.raw_text||'';document.getElementById('openOrderNote').textContent='Viewing saved order #'+x.id+' ('+(x.workflow_status||'New')+', '+(x.payment_status||'Unpaid')+')';show('review');render()}
async function loadOrders(){let r=await fetch('/api/orders',{headers:headers()});if(!r.ok)return;let o=await r.json();openOrders={};window._processedMax={};o.forEach(x=>{window._processedMax[x.customer_code]=Math.max(window._processedMax[x.customer_code]||0,x.last_inbox_id||0);if(!['Billed','Delivered','Cancelled'].includes(x.workflow_status||'New')&&!openOrders[x.customer_code])openOrders[x.customer_code]=x});
let counts={};o.forEach(x=>counts[x.workflow_status||'New']=(counts[x.workflow_status||'New']||0)+1);
window._allOrders=o;renderOrderFilters(counts);renderOrdersList();renderQueue();return;orders.innerHTML='<p>'+Object.entries(counts).map(([k,v])=>'<span class=pill>'+k+': '+v+'</span>').join('')+'</p>'+o.map(x=>{let ls=[];try{ls=JSON.parse(x.lines_json||'[]')}catch(e){}let total=ls.reduce((s,l)=>s+(parseFloat(l.qty)||0)*(parseFloat(l.rate)||0),0);
return '<div class="card order"><b>Order #'+x.id+'</b> · '+x.customer_code+' <span class=meta>'+ist(x.created_at)+'</span>'+(total?' · <b>Rs '+total.toFixed(2)+'</b>':'')+'<p>'+ls.map(l=>l.item+' x '+(l.qty??'?')+' '+l.unit).join(', ')+'</p><label>Status <select data-id="'+x.id+'" data-field="workflow_status" onchange="setStatus(this)">'+['New','Needs confirmation','Confirmed','Packing','Billed','Delivered','Cancelled'].map(s=>'<option '+(s===(x.workflow_status||'New')?'selected':'')+'>'+s+'</option>').join('')+'</select></label> <label>Payment <select data-id="'+x.id+'" data-field="payment_status" onchange="setStatus(this)">'+['Unpaid','Part paid','Paid'].map(s=>'<option '+(s===(x.payment_status||'Unpaid')?'selected':'')+'>'+s+'</option>').join('')+'</select></label></div>'}).join('')||'No saved orders yet';renderQueue()}
if(key.value)saveKey()
</script></body></html>`;



const CORS={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"content-type,x-dashboard-key,authorization","Access-Control-Allow-Methods":"GET,POST,PATCH,OPTIONS"};
function jsonCors(data,init={}){return Response.json(data,{...init,headers:{...(init.headers||{}),...CORS}})}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null,{headers:CORS});
    if (url.pathname === "/health") return Response.json({ status: "ok", service: "Sangam Order Desk", version: "2027-01-02-messages-inbox", webhook_signature_configured: !!env.META_APP_SECRET, whatsapp_sending_configured: !!(env.WHATSAPP_TOKEN && env.WHATSAPP_PHONE_ID), ai_configured: !!(env.AI||env.GEMINI_API_KEY), ai_provider: env.GEMINI_API_KEY ? "gemini-vision+cloudflare-fallback" : "cloudflare-vision-chain", gemini_configured: !!env.GEMINI_API_KEY, gemini_vision_model: env.GEMINI_VISION_MODEL || GEMINI_VISION_MODEL_DEFAULT, session_hours: SESSION_HOURS });
    if (url.pathname === "/" || url.pathname === "/website") return new Response("<!doctype html>\n<html lang=\"en\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">\n<title>Sangam Marketing Services | Office Supplies Wholesale Bengaluru</title>\n<meta name=\"description\" content=\"Sangam Marketing Services supplies office stationery, computer consumables, housekeeping, packing and pantry materials to businesses in Bengaluru.\">\n<style>body{font-family:Arial,sans-serif;margin:0;color:#17365d;line-height:1.6}header,main,footer{max-width:900px;margin:auto;padding:32px 20px}h1{font-size:42px;margin:8px 0}.tag{color:#3f69af;font-weight:bold}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px}.card{border:1px solid #d9eaf7;border-radius:14px;padding:18px}footer{background:#f4f8fc;max-width:none}footer div{max-width:900px;margin:auto}.todo{background:#fff2cc;padding:12px;border-radius:10px}</style></head>\n<body><header><p class=\"tag\">The Stationery World</p><h1>Sangam Marketing Services</h1><p>Wholesale supplier of office stationery, computer consumables, housekeeping, packing and pantry materials for businesses in Bengaluru.</p><p><strong>Original \u00b7 Honest \u00b7 Prompt Service</strong></p></header>\n<main><h2>What we supply</h2><div class=\"grid\">\n<section class=\"card\"><h3>Office Stationery</h3><p>Copier paper, pens, markers, files, folders, tapes, registers and desk essentials.</p></section>\n<section class=\"card\"><h3>Computer Consumables</h3><p>Toner, cartridges, storage media and computer accessories.</p></section>\n<section class=\"card\"><h3>Housekeeping</h3><p>Tissues, cleaning chemicals, cloths, mops, bins and hygiene supplies.</p></section>\n<section class=\"card\"><h3>Pantry</h3><p>Tea, coffee, packaged drinking water, biscuits, cups and pantry essentials.</p></section>\n<section class=\"card\"><h3>Packing Materials</h3><p>Wrap, covers, strapping and packing tools.</p></section>\n<section class=\"card\"><h3>Own Brands</h3><p>Quality products supplied through Sangam at optimised cost.</p></section></div>\n<h2>Contact</h2><p>Phone: <a href=\"tel:+919341236418\">+91 93412 36418</a></p><p class=\"todo\">Public business address and email to be copied from Meta before publishing, as approved by Deepika. WhatsApp ordering number is different and will be added after WhatsApp setup.</p></main>\n<footer><div><strong>Sangam Marketing Services</strong><br>Bengaluru, Karnataka, India</div></footer></body></html>\n", { headers: { "content-type": "text/html; charset=utf-8" } });
    if (url.pathname === "/privacy") return new Response(`<!doctype html><title>Sangam Order Desk Privacy Policy</title><main style="font-family:Arial;max-width:760px;margin:40px auto;line-height:1.6"><h1>Sangam Order Desk Privacy Policy</h1><p>Effective 27 December 2026.</p><p>Sangam Marketing Services uses Sangam Order Desk to receive and process WhatsApp order messages sent to Sangam, including message content, sender phone number/profile details provided by WhatsApp, order details and billing/rate history needed to fulfil orders and payment follow-up.</p><p>Data is used only to process orders, clarify items, prepare bills, provide service and meet legal/accounting duties. Data is not sold. Access is limited to authorised Sangam personnel and service providers needed to operate messaging/hosting.</p><p>Data is retained while needed for orders, accounts and legal records, then deleted or anonymised where practical. Customers may contact Sangam Marketing Services on +91 93412 36418 to request access, correction or deletion subject to legal/accounting retention.</p></main>`, { headers: { "content-type": "text/html; charset=utf-8" } });
    if (url.pathname === "/" || url.pathname === "/dashboard") return new Response(DASHBOARD, { headers: { "content-type": "text/html; charset=utf-8" } });

    if (url.pathname === "/api/session" && request.method === "POST") {
      const data = await request.json().catch(()=>({}));
      if (!env.DASHBOARD_KEY || !timingSafeEqual(data.key, env.DASHBOARD_KEY)) { await sysEvent(env,"warn","login_failed","Dashboard login failed"); return jsonCors({ error: "unauthorised" }, { status: 401 }); }
      await ensureTables(env); await audit(env,"login","dashboard","","","Session started ("+SESSION_HOURS+"h)");
      return jsonCors(await makeSession(env));
    }
    if (url.pathname.startsWith("/api/")) {
      if (!(await authorised(request, env))) return jsonCors({ error: "unauthorised" }, { status: 401 });
      // GET endpoints are read-only: no table creation, seeding or inserts on a fetch/poll.
      if (request.method !== "GET") await ensureTables(env);
      if (url.pathname === "/api/admin/status" && request.method === "GET") {
        const one = async q => { try { return await env.DB.prepare(q).first(); } catch(e) { return null; } };
        const many = async q => { try { return (await env.DB.prepare(q).all()).results || []; } catch(e) { return []; } };
        return jsonCors({
          status: "ok", version: "2027-01-02-messages-inbox",
          config: { webhook_signature_configured: !!env.META_APP_SECRET, whatsapp_sending_configured: !!(env.WHATSAPP_TOKEN && env.WHATSAPP_PHONE_ID), ai_configured: !!(env.AI||env.GEMINI_API_KEY), ai_provider: env.GEMINI_API_KEY ? "gemini-vision+cloudflare-fallback" : "cloudflare-vision-chain", gemini_configured: !!env.GEMINI_API_KEY, gemini_vision_model: env.GEMINI_VISION_MODEL || GEMINI_VISION_MODEL_DEFAULT, session_hours: SESSION_HOURS },
          counts: {
            inbox_messages: (await one("SELECT COUNT(*) AS n FROM inbox"))?.n ?? null,
            orders: (await one("SELECT COUNT(*) AS n FROM orders"))?.n ?? null,
            catalogue_items: (await one("SELECT COUNT(*) AS n FROM catalogue_items"))?.n ?? null,
            failed_deliveries: (await one("SELECT COUNT(*) AS n FROM inbox WHERE kind='status' AND body LIKE '%failed%'"))?.n ?? null,
            system_errors_24h: (await one("SELECT COUNT(*) AS n FROM system_events WHERE level='error' AND created_at >= datetime('now','-1 day')"))?.n ?? null
          },
          last_inbox_at: (await one("SELECT MAX(created_at) AS t FROM inbox"))?.t || null,
          recent_system_events: await many("SELECT level,kind,message,created_at FROM system_events ORDER BY id DESC LIMIT 20"),
          recent_audit: await many("SELECT action,entity,entity_id,customer_code,details,created_at FROM audit_log ORDER BY id DESC LIMIT 20")
        });
      }
      if (url.pathname === "/api/admin/export" && request.method === "POST") {
        const tables = ["inbox","orders","catalogue_items","customer_rates","rate_history","sender_codes","audit_log","system_events"];
        const dump = { exported_at: new Date().toISOString(), service: "Sangam Order Desk", tables: {} };
        for (const t of tables) { try { dump.tables[t] = (await env.DB.prepare("SELECT * FROM "+t).all()).results || []; } catch(e) { dump.tables[t] = { error: "table unavailable" }; } }
        await audit(env,"backup_export","database","","","Full JSON backup exported by authorised dashboard user");
        return new Response(JSON.stringify(dump), { headers: { ...CORS, "content-type": "application/json", "content-disposition": "attachment; filename=sangam-order-desk-backup.json" } });
      }
      if (url.pathname === "/api/admin/seed-catalogue" && request.method === "POST") {
        return jsonCors(await seedCatalogue(env));
      }
      if (url.pathname === "/api/inbox" && request.method === "GET") {
        // Read-only. Sender codes are created on the webhook write path, never here.
        const { results } = await env.DB.prepare("SELECT inbox.id,inbox.kind,inbox.body,inbox.created_at,substr(json_extract(inbox.raw_json,'$.from'),-4) AS sender_last4,COALESCE(sender_codes.code,'CUST-'||substr(json_extract(inbox.raw_json,'$.from'),-4)) AS customer_code, sender_codes.label AS customer_label, sender_codes.branch AS customer_branch FROM inbox LEFT JOIN sender_codes ON sender_codes.sender=json_extract(inbox.raw_json,'$.from') ORDER BY inbox.id DESC LIMIT 50").all();
        return jsonCors(results);
      }
      if (url.pathname === "/api/parse" && request.method === "POST") {
        const data = await request.json();
        return jsonCors(await parseWithCatalogue(env, data.customer || "", data.text || ""));
      }
      if (url.pathname === "/api/reread-image" && request.method === "POST") {
        const data = await request.json();
        const row = await env.DB.prepare("SELECT raw_json,kind,body FROM inbox WHERE id=?").bind(data.inbox_id).first();
        if (!row) return jsonCors({error:"message not found", check_photo:true},{status:404});
        let msg={}; try{msg=JSON.parse(row.raw_json||"{}")}catch(e){}
        const media = msg.image || msg.document || {};
        if (!media.id) return jsonCors({error:"No photo media stored for this message — check the original WhatsApp chat", check_photo:true},{status:404});
        const caption = media.caption || "";
        const { text: ocr, error, model: visionModel, missing_serials, fallback_reason } = await ocrImageDetailed(env, msg);
        if (!ocr) {
          const stored = caption ? "[image with caption — image reading failed, check photo] " + caption : "[image received — image reading failed, check photo]";
          try{ await env.DB.prepare("UPDATE inbox SET body=? WHERE id=?").bind(stored, data.inbox_id).run(); }catch(e){}
          await audit(env,"image_reread_failed","inbox",data.inbox_id,data.customer||"",error);
          return jsonCors({error:"Image reading failed — check photo. "+error, check_photo:true, text:caption, lines: caption ? await parseWithCatalogue(env,data.customer||"",caption) : []},{status:502});
        }
        const combined = combineCaptionOcr(caption, ocr); // replace stored reading; existing_text/old rows never appended
        try{ await env.DB.prepare("UPDATE inbox SET body=? WHERE id=?").bind("[image order] " + combined, data.inbox_id).run(); }catch(e){}
        const lines = await parseWithCatalogue(env, data.customer || "", combined);
        await audit(env,"image_reread","inbox",data.inbox_id,data.customer||"",lines.length+" rows from photo reading by "+(visionModel||"?")+(missing_serials&&missing_serials.length?"; missing serial(s) "+missing_serials.join(","):""));
        return jsonCors({ text: combined, ocr_text: ocr, lines, check_photo: !!(missing_serials && missing_serials.length) || !!fallback_reason, vision_model: visionModel || "", missing_serials: missing_serials || [], fallback_reason: fallback_reason || "" });
      }
      if (url.pathname === "/api/reply" && request.method === "POST") {
        const data = await request.json();
        if (!env.WHATSAPP_TOKEN || !env.WHATSAPP_PHONE_ID) return jsonCors({ error: "WhatsApp sending not configured yet" }, { status: 503 });
        const row = await env.DB.prepare("SELECT json_extract(raw_json,'$.from') AS sender FROM inbox WHERE id=?").bind(data.inbox_id).first();
        if (!row || !row.sender) return jsonCors({ error: "Sender not found for this message" }, { status: 404 });
        const res = await fetch(`https://graph.facebook.com/v21.0/${env.WHATSAPP_PHONE_ID}/messages`, { method: "POST", headers: { "Authorization": `Bearer ${env.WHATSAPP_TOKEN}`, "Content-Type": "application/json" }, body: JSON.stringify({ messaging_product: "whatsapp", to: row.sender, type: "text", text: { body: String(data.text || "").slice(0, 4000) } }) });
        const out = await res.json().catch(() => ({}));
        await storeOutgoing(env, { sender: row.sender, kind: "text", body: String(data.text || ""), wa_message_id: out.messages?.[0]?.id || null, delivery_status: res.ok ? "sent" : "failed", source: "manual" });
        if (!res.ok) { await sysEvent(env,"error","confirmation_send_failed","Meta rejected confirmation send, status "+res.status); await audit(env,"confirmation_send_failed","inbox",data.inbox_id,"","Meta status "+res.status); return jsonCors({ error: "Meta rejected send", detail: out.error?.message || res.status }, { status: 502 }); }
        await audit(env,"confirmation_sent","inbox",data.inbox_id,"","Free-form confirmation sent");
        return jsonCors({ sent: true, message_id: out.messages?.[0]?.id || null });
      }
      if (url.pathname === "/api/reply-template" && request.method === "POST") {
        const data = await request.json();
        if (!env.WHATSAPP_TOKEN || !env.WHATSAPP_PHONE_ID) return jsonCors({ error: "WhatsApp sending not configured yet" }, { status: 503 });
        const row = await env.DB.prepare("SELECT json_extract(raw_json,'$.from') AS sender FROM inbox WHERE id=?").bind(data.inbox_id).first();
        if (!row || !row.sender) return jsonCors({ error: "Sender not found" }, { status: 404 });
        const params = (data.params || []).map(v => ({ type: "text", text: String(v).slice(0, 500) }));
        const res = await fetch(`https://graph.facebook.com/v21.0/${env.WHATSAPP_PHONE_ID}/messages`, { method: "POST", headers: { "Authorization": `Bearer ${env.WHATSAPP_TOKEN}`, "Content-Type": "application/json" }, body: JSON.stringify({ messaging_product: "whatsapp", to: row.sender, type: "template", template: { name: data.template || "order_confirmation", language: { code: "en" }, components: [{ type: "body", parameters: params }] } }) });
        const out = await res.json().catch(() => ({}));
        await storeOutgoing(env, { sender: row.sender, kind: "template", body: "[Template: " + (data.template || "order_confirmation") + "] " + (data.params || []).join(" · "), wa_message_id: out.messages?.[0]?.id || null, delivery_status: res.ok ? "sent" : "failed", source: "template" });
        if (!res.ok) { await sysEvent(env,"error","template_send_failed","Meta rejected template send, status "+res.status); await audit(env,"template_send_failed","inbox",data.inbox_id,"","Meta status "+res.status); return jsonCors({ error: "Meta rejected template send", detail: out.error?.message || res.status }, { status: 502 }); }
        await audit(env,"template_sent","inbox",data.inbox_id,"","Template "+(data.template || "order_confirmation"));
        return jsonCors({ sent: true, template: data.template || "order_confirmation" });
      }

      // Messages inbox (WhatsApp-like). Authenticated only (above); responses
      // carry customer code/label/branch + last-4, never the full phone number.
      if (url.pathname === "/api/chats" && request.method === "GET") {
        const customers = (await env.DB.prepare("SELECT code,label,branch,person,substr(sender,-4) AS sender_last4,COALESCE(last_read_inbox_id,0) AS last_read FROM sender_codes").all().catch(() => ({ results: [] }))).results || [];
        const inboxRows = (await env.DB.prepare("SELECT inbox.id,inbox.kind,inbox.body,inbox.created_at,sender_codes.code AS customer_code FROM inbox LEFT JOIN sender_codes ON sender_codes.sender=json_extract(inbox.raw_json,'$.from') WHERE inbox.kind!='status' ORDER BY inbox.id DESC LIMIT 1000").all().catch(() => ({ results: [] }))).results || [];
        const outRows = (await env.DB.prepare("SELECT id,customer_code,kind,body,delivery_status,created_at FROM chat_messages ORDER BY id DESC LIMIT 1000").all().catch(() => ({ results: [] }))).results || [];
        const byCode = {};
        for (const c of customers) byCode[c.code] = { code: c.code, label: c.label || "", branch: c.branch || "", person: c.person || "", sender_last4: c.sender_last4 || "", last_read: c.last_read || 0, unread: 0, last_body: "", last_kind: "", last_at: "", last_direction: "", last_incoming_at: "" };
        const consider = (code, kind, body, at, direction, inboxId) => {
          if (!code) return;
          if (!byCode[code]) byCode[code] = { code, label: "", branch: "", person: "", sender_last4: "", last_read: 0, unread: 0, last_body: "", last_kind: "", last_at: "", last_direction: "", last_incoming_at: "" };
          const c = byCode[code];
          if (direction === "in") { if (!c.last_incoming_at || at > c.last_incoming_at) c.last_incoming_at = at; if (inboxId > c.last_read) c.unread++; }
          if (!c.last_at || at >= c.last_at) { c.last_at = at; c.last_kind = kind; c.last_body = chatPreview(kind, body); c.last_direction = direction; }
        };
        for (const r of inboxRows) consider(r.customer_code, r.kind, r.body, r.created_at, "in", r.id);
        for (const r of outRows) consider(r.customer_code, r.kind, r.body, r.created_at, "out", 0);
        const chats = Object.values(byCode).filter(c => c.last_at).sort((a, b) => String(b.last_at).localeCompare(String(a.last_at)))
          .map(({ last_read, ...c }) => ({ ...c, window_open: windowOpen(c.last_incoming_at) }));
        return jsonCors({ chats, total_unread: chats.reduce((n, c) => n + c.unread, 0) });
      }
      const chatMatch = url.pathname.match(/^\/api\/chats\/([^/]+)\/(messages|reply|read)$/);
      if (chatMatch) {
        const code = decodeURIComponent(chatMatch[1]), action = chatMatch[2];
        const cust = await env.DB.prepare("SELECT code,label,branch,person,sender,substr(sender,-4) AS sender_last4 FROM sender_codes WHERE code=?").bind(code).first().catch(() => null);
        if (!cust) return jsonCors({ error: "customer not found" }, { status: 404 });
        if (action === "read" && request.method === "POST") {
          const mx = await env.DB.prepare("SELECT MAX(inbox.id) AS m FROM inbox WHERE json_extract(inbox.raw_json,'$.from')=? AND inbox.kind!='status'").bind(cust.sender).first().catch(() => null);
          await env.DB.prepare("UPDATE sender_codes SET last_read_inbox_id=? WHERE code=?").bind(mx?.m || 0, code).run();
          return jsonCors({ read: true, code, last_read_inbox_id: mx?.m || 0 });
        }
        if (action === "messages" && request.method === "GET") {
          const inRows = (await env.DB.prepare("SELECT id,kind,body,raw_json,created_at FROM inbox WHERE json_extract(raw_json,'$.from')=? AND kind!='status' ORDER BY id ASC LIMIT 500").bind(cust.sender).all().catch(() => ({ results: [] }))).results || [];
          const statusRows = (await env.DB.prepare("SELECT message_id,body FROM inbox WHERE kind='status' ORDER BY id ASC LIMIT 1000").all().catch(() => ({ results: [] }))).results || [];
          const statusByWa = {};
          for (const st of statusRows) { const wa = String(st.message_id || "").replace(/:(sent|delivered|read|failed)$/, ""); const m = String(st.body || "").match(/\[delivery (\w+)/); if (wa && m) statusByWa[wa] = m[1]; }
          const outRows = (await env.DB.prepare("SELECT id,kind,body,wa_message_id,delivery_status,source,created_at FROM chat_messages WHERE customer_code=? ORDER BY id ASC LIMIT 500").bind(code).all().catch(() => ({ results: [] }))).results || [];
          const messages = [];
          for (const r of inRows) {
            let raw = {}; try { raw = JSON.parse(r.raw_json || "{}"); } catch(e) {}
            const media = raw.image || raw.audio || raw.voice || raw.document || raw.video || {};
            messages.push({ id: "in-" + r.id, inbox_id: r.id, direction: "in", kind: r.kind || "text", body: r.body || "", caption: media.caption || "", filename: media.filename || "", mime: media.mime_type || "", has_media: !!media.id, created_at: r.created_at });
          }
          for (const r of outRows) messages.push({ id: "out-" + r.id, direction: "out", kind: r.kind || "text", body: r.body || "", delivery_status: statusByWa[r.wa_message_id] || r.delivery_status || "sent", source: r.source || "", created_at: r.created_at });
          messages.sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)) || String(a.id).localeCompare(String(b.id)));
          const lastIncoming = inRows.length ? inRows[inRows.length - 1].created_at : "";
          return jsonCors({ customer: { code: cust.code, label: cust.label || "", branch: cust.branch || "", person: cust.person || "", sender_last4: cust.sender_last4 || "" }, messages: messages.slice(-300), window_open: windowOpen(lastIncoming), last_incoming_at: lastIncoming });
        }
        if (action === "reply" && request.method === "POST") {
          const data = await request.json().catch(() => ({}));
          const text = String(data.text || "").trim();
          if (!text) return jsonCors({ error: "message text required" }, { status: 400 });
          if (!env.WHATSAPP_TOKEN || !env.WHATSAPP_PHONE_ID) return jsonCors({ error: "WhatsApp sending not configured yet" }, { status: 503 });
          const lastIn = await env.DB.prepare("SELECT MAX(created_at) AS t FROM inbox WHERE json_extract(raw_json,'$.from')=? AND kind!='status'").bind(cust.sender).first().catch(() => null);
          if (!windowOpen(lastIn?.t)) return jsonCors({ error: "24-hour window closed — customer must message first, or send an approved template from Order Review", template_required: true }, { status: 409 });
          const res = await fetch(`https://graph.facebook.com/v21.0/${env.WHATSAPP_PHONE_ID}/messages`, { method: "POST", headers: { "Authorization": `Bearer ${env.WHATSAPP_TOKEN}`, "Content-Type": "application/json" }, body: JSON.stringify({ messaging_product: "whatsapp", to: cust.sender, type: "text", text: { body: text.slice(0, 4000) } }) });
          const out = await res.json().catch(() => ({}));
          const waId = out.messages?.[0]?.id || null;
          const storedId = await storeOutgoing(env, { customer_code: code, sender: cust.sender, kind: "text", body: text, wa_message_id: waId, delivery_status: res.ok ? "sent" : "failed", source: "manual" });
          await audit(env, res.ok ? "chat_reply_sent" : "chat_reply_failed", "customer", code, code, res.ok ? "Manual reply from Messages tab" : "Meta status " + res.status);
          if (!res.ok) return jsonCors({ error: "Meta rejected send", detail: out.error?.message || res.status, message: { id: "out-" + storedId, direction: "out", kind: "text", body: text, delivery_status: "failed", created_at: new Date().toISOString().replace("T", " ").slice(0, 19) } }, { status: 502 });
          return jsonCors({ sent: true, message: { id: "out-" + storedId, direction: "out", kind: "text", body: text, delivery_status: "sent", created_at: new Date().toISOString().replace("T", " ").slice(0, 19) } });
        }
      }
      if (url.pathname === "/api/orders" && request.method === "GET") {
        const { results } = await env.DB.prepare("SELECT id,customer_code,status,created_at,workflow_status,payment_status,updated_at,lines_json,raw_text,COALESCE(last_inbox_id,0) AS last_inbox_id FROM orders ORDER BY id DESC LIMIT 50").all();
        return jsonCors(results);
      }
      if (url.pathname === "/api/orders" && request.method === "POST") {
        const data = await request.json();
        const status = data.lines.some(l => String(l.status).includes("Needs")) ? "Needs confirmation" : (data.lines.some(l=>l.status==="Confirmed") ? "Confirmed" : "Ready to review");
        let open = null;
        try { open = await env.DB.prepare("SELECT id,lines_json,workflow_status FROM orders WHERE customer_code=? AND COALESCE(workflow_status,'New') NOT IN ('Billed','Delivered','Cancelled') ORDER BY id DESC LIMIT 1").bind(data.customer).first(); } catch(e) {}
        let inserted;
        if (open) {
          let merged = []; try { merged = JSON.parse(open.lines_json || "[]"); } catch(e) {}
          for (const l of data.lines) { const ex = merged.find(m => m.item === l.item && m.unit === l.unit); if (ex && ex.qty != null && l.qty != null) ex.qty = Number(ex.qty) + Number(l.qty); else merged.push(l); }
          await env.DB.prepare("UPDATE orders SET lines_json=?, raw_text=raw_text || ' | ' || ?, status=?, workflow_status=?, last_inbox_id=?, updated_at=CURRENT_TIMESTAMP WHERE id=?").bind(JSON.stringify(merged), data.text || "", status, status==="Ready to review"?"New":status, data.inbox_id || 0, open.id).run();
          inserted = { meta: { last_row_id: open.id } };
        } else {
          inserted = await env.DB.prepare("INSERT INTO orders(customer_code,raw_text,lines_json,status,workflow_status,last_inbox_id) VALUES(?,?,?,?,?,?)").bind(data.customer, data.text || "", JSON.stringify(data.lines), status, status==="Ready to review"?"New":status, data.inbox_id || 0).run();
        }
        for (const l of data.lines) {
          if (l.rate === null || l.rate === undefined || l.rate === "") continue;
          const old = l.previous_rate, store = !!l.store_default;
          if (old !== null && old !== undefined && Number(l.rate) !== Number(old))
            { await env.DB.prepare("INSERT INTO rate_history(customer_code,item,unit,old_rate,new_rate,stored_as_default) VALUES(?,?,?,?,?,?)").bind(data.customer, l.item, l.unit, old, l.rate, store ? 1 : 0).run(); await audit(env,"rate_changed","customer_rate",l.item,data.customer,old+" -> "+l.rate+" per "+l.unit+(store?" (stored as default)":" (this bill only)")); }
          if (old === null || old === undefined || store)
            await env.DB.prepare("INSERT INTO customer_rates(customer_code,item,unit,default_rate,last_rate) VALUES(?,?,?,?,?) ON CONFLICT(customer_code,item,unit) DO UPDATE SET default_rate=excluded.default_rate,last_rate=excluded.last_rate,updated_at=CURRENT_TIMESTAMP").bind(data.customer, l.item, l.unit, l.rate, l.rate).run();
          else
            await env.DB.prepare("UPDATE customer_rates SET last_rate=?,updated_at=CURRENT_TIMESTAMP WHERE customer_code=? AND item=? AND unit=?").bind(l.rate, data.customer, l.item, l.unit).run();
        }
        await saveBrandPrefs(env, data.customer, data.lines.filter(l=>l.status==="Confirmed"));
        await audit(env, open ? "order_merged" : "order_created", "order", inserted.meta.last_row_id, data.customer, status+" · "+(data.lines||[]).length+" lines");
        return jsonCors({ saved_order_id: inserted.meta.last_row_id, status });
      }
      if (url.pathname.startsWith("/api/orders/") && request.method === "PATCH") {
        const id = url.pathname.split("/").pop(); const data = await request.json();
        const wf = ["New","Needs confirmation","Confirmed","Packing","Billed","Delivered","Cancelled"];
        const pay = ["Unpaid","Part paid","Paid"];
        if (data.workflow_status && !wf.includes(data.workflow_status)) return jsonCors({error:"bad workflow status"},{status:400});
        if (data.payment_status && !pay.includes(data.payment_status)) return jsonCors({error:"bad payment status"},{status:400});
        const before = await env.DB.prepare("SELECT customer_code,workflow_status,payment_status FROM orders WHERE id=?").bind(id).first();
        await env.DB.prepare("UPDATE orders SET workflow_status=COALESCE(?,workflow_status), payment_status=COALESCE(?,payment_status), updated_at=CURRENT_TIMESTAMP WHERE id=?").bind(data.workflow_status||null,data.payment_status||null,id).run();
        if (data.workflow_status) await audit(env,"order_status_changed","order",id,before?.customer_code||"",(before?.workflow_status||"New")+" -> "+data.workflow_status);
        if (data.payment_status) await audit(env,"payment_status_changed","order",id,before?.customer_code||"",(before?.payment_status||"Unpaid")+" -> "+data.payment_status);
        return jsonCors({updated:true,id});
      }
      if ((url.pathname.startsWith("/api/media/") || url.pathname === "/api/transcribe") && request.method !== "OPTIONS") {
        if (!env.WHATSAPP_TOKEN) return jsonCors({error:"token missing"},{status:503});
        let inboxId = url.pathname.startsWith("/api/media/") ? url.pathname.split("/").pop() : (await request.json()).inbox_id;
        const row = await env.DB.prepare("SELECT raw_json,kind FROM inbox WHERE id=?").bind(inboxId).first();
        if (!row) return jsonCors({error:"message not found"},{status:404});
        const msg = JSON.parse(row.raw_json || "{}");
        const media = msg.image || msg.audio || msg.voice || msg.document || msg.video || {};
        if (!media.id) return jsonCors({error:"no media in this message"},{status:404});
        const metaRes = await fetch(`https://graph.facebook.com/v21.0/${media.id}`, {headers:{Authorization:`Bearer ${env.WHATSAPP_TOKEN}`}});
        const meta = await metaRes.json().catch(()=>({}));
        if (!metaRes.ok || !meta.url) return jsonCors({error:"Meta media lookup failed",detail:meta.error?.message||metaRes.status},{status:502});
        const fileRes = await fetch(meta.url, {headers:{Authorization:`Bearer ${env.WHATSAPP_TOKEN}`}});
        if (!fileRes.ok) return jsonCors({error:"media download failed"},{status:502});
        if (url.pathname === "/api/transcribe") {
          if (!env.AI) return jsonCors({error:"AI transcription not enabled yet"},{status:503});
          const buf = await fileRes.arrayBuffer();
          let out;
          try { let bin=""; const bytes=new Uint8Array(buf); for (let i=0;i<bytes.length;i+=8192) bin += String.fromCharCode(...bytes.subarray(i,i+8192)); out = await env.AI.run("@cf/openai/whisper-large-v3-turbo", {audio: btoa(bin)}); }
          catch(e) { out = await env.AI.run("@cf/openai/whisper", {audio:[...new Uint8Array(buf)]}); }
          return jsonCors({text: out.text || ""});
        }
        return new Response(fileRes.body, {headers:{...CORS,"Content-Type": meta.mime_type || fileRes.headers.get("content-type") || "application/octet-stream","Content-Disposition":"inline"}});
      }
      if (url.pathname === "/api/customers" && request.method === "PATCH") {
        const data = await request.json();
        await env.DB.prepare("UPDATE sender_codes SET label=?, branch=? WHERE code=?").bind(String(data.label||"").slice(0,120), String(data.branch||"").slice(0,80), data.code).run();
        await audit(env,"company_name_changed","customer",data.code,data.code,String(data.label||"")+(data.branch?" — "+data.branch:""));
        return jsonCors({updated:true, code:data.code, label:data.label});
      }
      if (url.pathname === "/api/items" && request.method === "GET") {
        // Read-only, always. Seeding is POST /api/admin/seed-catalogue only.
        const { results } = await env.DB.prepare("SELECT name,category,subcategory,unit,aliases FROM catalogue_items ORDER BY category,name").all();
        return jsonCors(results);
      }
      if (url.pathname === "/api/items" && request.method === "POST") {
        const d = await request.json();
        if (!d.name) return jsonCors({ error: "name required" }, { status: 400 });
        await env.DB.prepare("INSERT INTO catalogue_items(name,category,subcategory,unit,aliases) VALUES(?,?,?,?,?) ON CONFLICT(name) DO UPDATE SET category=excluded.category,subcategory=excluded.subcategory,unit=excluded.unit,aliases=excluded.aliases")
          .bind(d.name, d.category || "", d.subcategory || "", d.unit || "", d.aliases || "").run();
        await audit(env,"catalogue_item_saved","catalogue_item",d.name,"",(d.category||"")+" / "+(d.subcategory||"")+" · "+(d.unit||""));
        return jsonCors({ saved: d.name });
      }
      return jsonCors({ error: "not found" }, { status: 404 });
    }

    if (url.pathname !== "/webhooks/whatsapp") return new Response("Not found", { status: 404 });
    if (request.method === "GET") {
      const mode = url.searchParams.get("hub.mode"), token = url.searchParams.get("hub.verify_token"), challenge = url.searchParams.get("hub.challenge") || "";
      if (mode === "subscribe" && env.WHATSAPP_VERIFY_TOKEN && token === env.WHATSAPP_VERIFY_TOKEN)
        return new Response(challenge, { headers: { "content-type": "text/plain" } });
      return new Response("Forbidden", { status: 403 });
    }
    if (request.method === "POST") {
      await ensureTables(env);
      const rawBody = await request.text();
      const sig = await verifyMetaSignature(request, env, rawBody);
      if (sig === "invalid") { await sysEvent(env,"error","webhook_signature_invalid","Rejected webhook with invalid Meta signature"); return new Response("Invalid signature", { status: 401 }); }
      if (sig === "not_configured") {
        const recent = await env.DB.prepare("SELECT id FROM system_events WHERE kind='webhook_signature_not_configured' AND created_at >= datetime('now','-1 hour') LIMIT 1").first().catch(()=>null);
        if (!recent) await sysEvent(env,"warn","webhook_signature_not_configured","META_APP_SECRET not set; webhook accepted without signature verification");
      }
      let payload = {}; try { payload = JSON.parse(rawBody || "{}"); } catch(e) { await sysEvent(env,"error","webhook_bad_json","Webhook body was not valid JSON"); return new Response("Bad JSON", { status: 400 }); }
      let received = 0;
      for (const entry of payload.entry || []) for (const change of entry.changes || [])
        for (const echo of change.value?.message_echoes || []) {
          await storeOutgoing(env, { sender: echo.to || "", kind: echo.type || "text", body: echo.text?.body || ("[" + (echo.type || "message") + " sent from WhatsApp app]"), wa_message_id: echo.id || null, delivery_status: "sent", source: "echo" });
          received++;
        }
        for (const message of change.value?.messages || []) {
          const media = message.image || message.audio || message.voice || message.document || message.video || {};
          const caption = media.caption || "";
          const body = message.text?.body || (caption ? `[${message.type} with caption] ${caption}` : `[${message.type || "message"} received - human check${media.id ? " - media id stored" : ""}]`);
          const result = await env.DB.prepare("INSERT OR IGNORE INTO inbox (message_id, kind, body, raw_json) VALUES (?, ?, ?, ?)")
            .bind(message.id || crypto.randomUUID(), message.type || "", body, JSON.stringify(message)).run();
          if (result.meta.changes) { received++; await autoReply(env, message, body, result.meta.last_row_id); }
        }
      for (const entry of payload.entry || []) for (const change of entry.changes || [])
        for (const st of change.value?.statuses || []) {
          const err = st.errors?.[0]?.title || st.errors?.[0]?.message || "";
          await env.DB.prepare("INSERT OR IGNORE INTO inbox (message_id, kind, body, raw_json) VALUES (?, ?, ?, ?)")
            .bind((st.id || crypto.randomUUID()) + ":" + st.status, "status", `[delivery ${st.status}${err ? " - " + err : ""}]`, JSON.stringify(st)).run();
          try { await env.DB.prepare("UPDATE chat_messages SET delivery_status=? WHERE wa_message_id=?").bind(st.status, st.id).run(); } catch(e) {}
        }
      return jsonCors({ received });
    }
    return new Response("Method not allowed", { status: 405 });
  }
};

export { parseOrder, parseOrderAI, extractQtyUnit, applyTissueGuard, applyCategoryGuard, isOcrArtefact, isHeaderLine, orderLinesBySource, splitOrderText, cleanOrderText, combineCaptionOcr, mergeExistingWithOcr, dedupeLines, isProseLine, runVisionChain, VISION_MODELS, runGeminiVision, GEMINI_VISION_MODEL_DEFAULT, GEMINI_VISION_FALLBACK_DEFAULT, missingSerials, unionTranscriptions, reconcileWithSource, VISION_PROMPT, chatPreview, windowOpen, storeOutgoing };
