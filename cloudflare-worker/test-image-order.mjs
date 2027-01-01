// Image-order regression tests: tissue near-neighbours, original line order,
// media endpoint CORS/error behaviour. Run: node cloudflare-worker/test-image-order.mjs
import worker, { parseOrder, parseOrderAI, applyTissueGuard, orderLinesBySource, cleanOrderText, combineCaptionOcr, runVisionChain, VISION_MODELS } from './src/index.js'

let pass = 0
const ok = (cond, name) => { if (!cond) { console.error('FAIL', name); process.exitCode = 1 } else { pass++; console.log('ok', name) } }

// The exact order Deepika tested (extracted text), original order preserved.
const text = 'Hi a new order\nChettiar tissue 5 nos\nMop refill 2 nos\nadd tissue roll 5 nos'
const lines = applyTissueGuard(parseOrder(text), ['Chettiar Tissue Roll', 'Toilet Tissue Roll', 'ORIGAMI TOILET ROLL', 'KIMBERLEY TOILET ROLL', 'Mop Refill'])
ok(lines.length === 3, 'three rows, no greeting row')
ok(lines[0].item === 'Chettiar Tissue Roll' && lines[0].status === 'Ready to review', 'Chettiar tissue -> Chettiar item, Ready')
ok(lines[1].item === 'Mop Refill' && lines[1].status === 'Ready to review', 'Mop refill Ready, second row')
ok(lines[2].item === 'Tissue Roll (confirm which)' && lines[2].status === 'Needs confirmation', 'generic tissue roll not confidently Toilet')
ok(/Chettiar Tissue Roll/.test(lines[2].question) && /Toilet Tissue Roll/.test(lines[2].question), 'tissue question lists variants')
ok(lines.every(l => l.qty === 5 || l.qty === 2), 'quantities intact')

// Near neighbours stay distinct.
ok(parseOrder('toilet tissue roll 5 nos')[0].item === 'Toilet Tissue Roll', 'explicit toilet tissue -> Toilet')
ok(parseOrder('c fold tissue 2 box')[0].item === 'C-Fold Tissue', 'c fold distinct')
ok(parseOrder('tissue napkin 3 bundle')[0].item === 'Tissue Napkin', 'napkin distinct')
const aiGuess = applyTissueGuard([{ customer_text: 'tissue roll 5 nos', item: 'Toilet Tissue Roll', status: 'Ready to review', question: '' }], [])
ok(aiGuess[0].status === 'Needs confirmation' && aiGuess[0].item !== 'Toilet Tissue Roll', 'AI guess overridden by guard')

// AI-reordered rows are restored to source order.
const reordered = [lines[2], lines[0], lines[1]]
const restored = orderLinesBySource(reordered, text)
ok(restored.map(l => l.item).join('|') === 'Chettiar Tissue Roll|Mop Refill|Tissue Roll (confirm which)', 'row order restored to image order')

// Media endpoint: no-auth 401; authorised mock returns image bytes WITH CORS
// (missing CORS was why View photo silently did nothing cross-origin).
const env = {
  DASHBOARD_KEY: 'test-key', WHATSAPP_TOKEN: 'tok',
  DB: { prepare: () => ({ bind: () => ({ first: async () => ({ raw_json: JSON.stringify({ image: { id: 'm1' } }), kind: 'image' }) }) }) }
}
const realFetch = globalThis.fetch
globalThis.fetch = async url => String(url).includes('graph.facebook.com')
  ? Response.json({ url: 'https://media.example/x.jpg', mime_type: 'image/jpeg' })
  : new Response(new Uint8Array([0xff, 0xd8, 0xff]), { headers: { 'content-type': 'image/jpeg' } })
try {
  const noAuth = await worker.fetch(new Request('https://w/api/media/1'), env)
  ok(noAuth.status === 401, 'media no-auth 401')
  const res = await worker.fetch(new Request('https://w/api/media/1', { headers: { 'x-dashboard-key': 'test-key' } }), env)
  ok(res.status === 200 && res.headers.get('access-control-allow-origin') === '*', 'media 200 with CORS')
  ok((res.headers.get('content-type') || '').includes('image/jpeg'), 'media content-type image')
  ok((await res.arrayBuffer()).byteLength === 3, 'media bytes proxied')
  // Expired media: Meta lookup fails -> JSON error the UI can show, not a blank tab.
  globalThis.fetch = async () => Response.json({ error: { message: 'expired' } }, { status: 400 })
  const gone = await worker.fetch(new Request('https://w/api/media/1', { headers: { 'x-dashboard-key': 'test-key' } }), env)
  ok(gone.status === 502 && (await gone.json()).error.includes('media lookup'), 'expired media -> visible error')
} finally { globalThis.fetch = realFetch }


// Placeholder never parsed (was creating a bogus Check Cloth row).
ok(parseOrder('[image received - human check - media id stored]').length === 0, 'placeholder alone -> no rows')
ok(parseOrder('[image received — image reading failed, check photo]').length === 0, 'failed placeholder -> no rows')
ok(cleanOrderText('[image order] Sugar 5 kg') === 'Sugar 5 kg', 'image order prefix stripped')
ok(combineCaptionOcr('Sugar 5 kg', 'Sugar 5 kg\nElaichi 2 pkt') === 'Sugar 5 kg\nElaichi 2 pkt', 'caption+OCR deduped, OCR order first')

// Long handwritten list: chunked AI parse keeps all 22 rows in order.
const longLines = Array.from({length:22}, (_,i)=>`Item${i+1} sugar ${i+1} kg`)
const aiEnv = { DB:{ prepare:()=>({ all: async()=>({results:[]}) }) },
  AI:{ run: async (model, opts) => {
    const msg = opts.messages[0].content
    const rows = [...msg.matchAll(/Item(\d+) sugar (\d+) kg/g)].map(m=>({customer_text:`Item${m[1]} sugar ${m[2]} kg`, item:'Sugar', subcategory:'', qty:Number(m[2]), unit:'kg', question:'Confirm packet weight'}))
    return { response: JSON.stringify(rows) }
  }}}
const longParsed = await parseOrderAI(aiEnv, longLines.join('\n'))
ok(longParsed.length === 22, 'long list 22 rows, got '+longParsed.length)
ok(longParsed[0].qty===1 && longParsed[21].qty===22, 'long list order preserved')

// Re-read endpoint: mock DB/AI/fetch. OCR long list stored + rows returned; failure -> 502 check_photo.
function mockEnv({aiText, caption='Sugar 5 kg'}) {
  const updates=[]
  const env={ DASHBOARD_KEY:'test-key', WHATSAPP_TOKEN:'tok', _updates:updates,
    AI:{ run: async (model, opts) => {
      if (VISION_MODELS.includes(model)) { if (aiText===null) throw new Error('vision down'); return { choices:[{message:{content:aiText}}] } }
      const msg=opts.messages[0].content
      const src=msg.slice(msg.lastIndexOf('Message: ')+9)
      let rows=[]; try{ rows=JSON.parse(src).split('\n').filter(Boolean).map(line=>({customer_text:line,item:line.replace(/\d+.*$/,'').trim()||'Sugar',subcategory:'',qty:Number((line.match(/(\d+)/)||[])[1]||1),unit:'nos',question:''})) }catch(e){}
      return { response: JSON.stringify(rows) }
    }},
    DB:{ batch: async()=>[],
      prepare:(sql)=>({ bind:(...args)=>({
        first: async()=> sql.includes('FROM inbox') ? { raw_json: JSON.stringify({image:{id:'m1',caption}}), kind:'image', body:'[image received - human check - media id stored]' } : null,
        all: async()=>({results:[{name:'Sugar',aliases:'sugar'},{name:'Check Cloth',aliases:'check cloth'}]}),
        run: async()=>{ if(sql.startsWith('UPDATE inbox')) updates.push(args[0]); return {meta:{changes:1}} }
      }), all: async()=>({results:[]}), run: async()=>({meta:{changes:1}}) })
    } }
  return env
}
globalThis.fetch = async url => String(url).includes('graph.facebook.com')
  ? Response.json({ url:'https://media.example/x.jpg', mime_type:'image/jpeg' })
  : new Response(new Uint8Array([0xff,0xd8,0xff]), {headers:{'content-type':'image/jpeg'}})
try {
  const ocr22 = ['Sugar 5 kg', ...Array.from({length:21},(_,i)=>`Housekeeping item ${i+2} ${i+2} nos`)].join('\n')
  const env2 = mockEnv({aiText: ocr22})
  const rr = await worker.fetch(new Request('https://w/api/reread-image',{method:'POST',headers:{'x-dashboard-key':'test-key','content-type':'application/json'},body:JSON.stringify({inbox_id:9,customer:'CUST-002',existing_text:'[image received - human check - media id stored]\nChettiar tissue 5 nos'})}), env2)
  const rd = await rr.json()
  ok(rr.status===200, 'reread 200, got '+rr.status+' '+JSON.stringify(rd).slice(0,200))
  ok(rd.lines.length===22, 'reread REPLACES old rows: 22 OCR (caption deduped), existing not appended, got '+rd.lines.length)
  ok(rd.lines[0].customer_text==='Sugar 5 kg', 'reread first row is photo first line')
  ok(!rd.lines.some(l=>/human check|media id/.test(l.customer_text)), 'no placeholder row in reread')
  ok(env2._updates.some(u=>u.startsWith('[image order] Sugar 5 kg')), 'OCR reading stored in inbox')
  const env3 = mockEnv({aiText:null, caption:''})
  const fr = await worker.fetch(new Request('https://w/api/reread-image',{method:'POST',headers:{'x-dashboard-key':'test-key','content-type':'application/json'},body:JSON.stringify({inbox_id:9,customer:'CUST-002'})}), env3)
  const fd = await fr.json()
  ok(fr.status===502 && fd.check_photo===true && /check photo/i.test(fd.error), 'OCR failure -> 502 check-photo banner data')
  ok(Array.isArray(fd.lines) && fd.lines.length===0, 'OCR failure -> no placeholder rows')
  const noAuth2 = await worker.fetch(new Request('https://w/api/reread-image',{method:'POST',body:'{}'}), env3)
  ok(noAuth2.status===401, 'reread no-auth 401')
} finally { globalThis.fetch = realFetch }

console.log(pass + ' checks passed')

// Vision chain: 5016 -> authorised agree -> retry; verify pass corrects/adds.
ok(VISION_MODELS[0].includes('llama-3.2-11b-vision'), 'llama vision primary after authorised agree')
ok(VISION_MODELS.length>=3, 'three vision models in chain')
const calls=[]
const chainEnv={ DB:{ prepare:()=>({ bind:()=>({ run: async()=>({}) }) }) },
  AI:{ run: async(model,opts)=>{ calls.push([model,opts])
    if (opts.prompt==='agree') return { response:'agreed' }
    if (model.includes('llama') && calls.filter(c=>c[0].includes('llama')&&c[1].prompt!=='agree').length===1) throw new Error("5016: Prior to using this model, you must submit the prompt 'agree'")
    if (model.includes('llama')) return { response:'Sugar 5 kg\nTissue rolls 5 nos' }
    ok(opts.messages[0].content.some(c=>c.type==='image_url'), 'verify pass gets photo')
    ok(/LINE BY LINE/.test(opts.messages[0].content[0].text), 'verify prompt line-by-line')
    return { choices:[{message:{content:'Sugar 5 kg\nTissue rolls 5 nos\nElaichi 2 pkt [unclear]'}}] } } } }
const chained = await runVisionChain(chainEnv, 'data:image/jpeg;base64,AAAA', 'Transcribe every line')
ok(calls.some(c=>c[1].prompt==='agree'), 'agree submitted once on 5016')
ok(chained.text.includes('Elaichi 2 pkt [unclear]'), 'verify pass added missed line, unclear flagged')
ok(/verify:/.test(chained.model), 'two-pass model recorded')
const deadEnv={ DB:chainEnv.DB, AI:{ run: async()=>{ throw new Error('down') } } }
const dead = await runVisionChain(deadEnv, 'data:image/jpeg;base64,AAAA', 'x')
ok(!dead.text && /all vision models/.test(dead.error), 'all vision fail -> clear error')
ok(combineCaptionOcr('tissue roll 5 nos', 'Tissue rolls 5 nos\nMop refill 2 nos')==='Tissue rolls 5 nos\nMop refill 2 nos', 'tissue rolls/roll deduped')
console.log(pass + ' checks passed (with vision chain)')

// Two-pass OCR artefact regression (34 rows in Deepika's tab): heading +
// line numbers 1-15 became unmatched rows; wrong-category matches.
import { applyCategoryGuard, isOcrArtefact } from './src/index.js'
const ocr34 = ['**Corrected Transcription:**',
 ...Array.from({length:15},(_,i)=>String(i+1)),
 '1. Sugar 5 kg','2. Elaichi 1 Pckt','3. Vim Gel 5 Litre','4. Godrej Aer 5 Sprays',
 '5. Washroom tissue 5 nos','6. Paper glasses 2 pkt','7. Chettiar tissue 5 nos',
 '8. Mop refill 2 nos','[unclear]','9. Floor cleaner 5 Litre','10. Garbage covers 3 pkt'].join('\n')
const clean34 = parseOrder(ocr34)
ok(!clean34.some(l=>/transcription/i.test(l.customer_text)), 'heading not a row')
ok(!clean34.some(l=>/^\d+$/.test(l.customer_text.trim())), 'line numbers not rows')
ok(clean34.length===10, '34-row transcript -> 10 clean rows, got '+clean34.length+' '+JSON.stringify(clean34.map(l=>l.customer_text)))
const byText = t => clean34.find(l=>l.customer_text.toLowerCase().includes(t))
ok(byText('elaichi').item==='ELAICHI' && byText('elaichi').qty===1 && byText('elaichi').unit==='pkt', 'elaichi 1 Pckt -> ELAICHI pkt, not marker')
ok(/vim/i.test(byText('vim').item) && byText('vim').qty===5 && byText('vim').unit==='litre', 'Vim Gel 5 Litre -> Vim litre, not Aer')
ok(byText('aer').qty===5 && byText('aer').unit==='spray', '5 Sprays extracted')
ok(/tissue/i.test(byText('washroom').item) && !/file|folder/i.test(byText('washroom').item), 'washroom tissue not files/folders')
ok(!/garbage/i.test(byText('paper glasses').item), 'paper glasses not garbage cover')
ok(byText('floor cleaner').unit==='litre', 'floor cleaner litre')
ok(isOcrArtefact('Corrected Transcription:') && isOcrArtefact('7') && isOcrArtefact('[unclear]'), 'artefact detector')
// AI wrong-category guesses rejected to unmatched Needs-confirmation.
const wrong = applyCategoryGuard([
 {customer_text:'Elaichi 1 Pckt',item:'White Board Marker',status:'Ready to review',question:''},
 {customer_text:'Vim Gel 5 Litre',item:'Godrej Aer',status:'Ready to review',question:''},
 {customer_text:'Washroom tissue 5 nos',item:'Files and Folders',status:'Ready to review',question:''},
 {customer_text:'Paper glasses 2 pkt',item:'Garbage Cover Medium',status:'Ready to review',question:''}])
ok(wrong.every(l=>l.item==='Unmatched item'&&l.status==='Needs confirmation'), 'wrong-category AI matches rejected')
console.log(pass + ' checks passed (with OCR artefact guard)')

// 54-row re-read regression: Details: heading, item/Quantity split rows,
// Note: prose summary, old rows appended as duplicates.
import { dedupeLines, isProseLine } from './src/index.js'
const items54 = [
 ['Sugar','5 kg'],['Taj Mahal tea bags','2 pkt'],['Bisleri water 250 ml','4 case'],
 ['Paper plates','3 pkt'],['Flachi','1 pkt'],['Papar Glow paper glasses','2 pkt'],
 ['Godrej Aer room spray','5 sprays'],['Tissue rolls','5 nos'],['Toilet tissue','5 nos'],
 ['Chettiar tissue','5 nos'],['Mop refill','2 nos'],['Floor cleaner','5 litre'],
 ['Glass cleaner','1 can'],['Harpic toilet cleaner','2 nos'],['Phenyl','1 litre'],
 ['Soap','6 nos'],['Handwash','2 nos'],['Garbage covers','3 pkt'],['Check cloth','4 nos']]
const ocr54 = ['Details:',
 ...items54.flatMap(([n,q])=>[n,'Quantity: '+q]),
 'Note: The list includes various cleaning supplies and pantry items.',
 'Quantities range from 1 to 6 across the items.',
 'Overall this is a housekeeping order with cleaning supplies.'].join('\n')
const clean54 = parseOrder(ocr54)
ok(clean54.length>=16 && clean54.length<=19, '54-row transcript -> 16-19 clean rows, got '+clean54.length+' '+JSON.stringify(clean54.map(l=>l.customer_text)))
ok(!clean54.some(l=>/^(details|note|quantity)\b/i.test(l.customer_text)), 'no Details/Note/Quantity rows')
ok(!clean54.some(l=>/includes various|quantities range|cleaning supplies/i.test(l.customer_text)), 'no prose summary rows')
ok(clean54[0].item==='Sugar' && clean54[0].qty===5 && clean54[0].unit==='kg', 'Quantity line merged into Sugar 5 kg')
ok(clean54.find(l=>/chettiar/i.test(l.customer_text)).item==='Chettiar Tissue Roll', 'Chettiar row intact in photo order position')
ok(cleanOrderText('Sugar - Quantity: 5 kg')==='Sugar 5 kg', 'inline Quantity label stripped')
ok(isProseLine('Note: includes various items') && !isProseLine('Notebook 200 pages 10 nos'), 'prose detector, notebook safe')
const dup = dedupeLines([...clean54, ...clean54])
ok(dup.length===clean54.length, 'same item+qty+unit deduped across passes')
ok(combineCaptionOcr('Chettiar tissue 5 nos\nNew caption item 1 nos', ocr54).split('\n').filter(l=>/chettiar/i.test(l)).length===1, 'caption line already in photo deduped')
console.log(pass + ' checks passed (with 54-row re-read guard)')

// Gemini vision primary (Deepika accepted free-tier data use 2027-01-01):
// success uses Gemini (2 passes), failure falls back to Cloudflare, no key
// uses Cloudflare only. Mock fetch for Gemini endpoint.
{
  const realF = globalThis.fetch
  const geminiCalls = []
  const db = { prepare: () => ({ bind: () => ({ run: async () => ({}) }) }) }
  const cfAI = { run: async () => ({ response: 'Cloudflare fallback line 1 nos' }) }
  // success: pass1 + verify
  globalThis.fetch = async (url, opts) => {
    geminiCalls.push([String(url), JSON.parse(opts.body)])
    const body = JSON.parse(opts.body)
    const isVerify = /verifying a transcription/.test(body.contents[0].parts[0].text)
    ok(body.contents[0].parts[1].inlineData.mimeType === 'image/jpeg' && body.contents[0].parts[1].inlineData.data === 'AAAA', 'gemini inlineData image part')
    return Response.json({ candidates: [{ content: { parts: [{ text: isVerify ? 'Sugar 5 kg\nElaichi 2 pkt' : 'Sugar 5 kg' }] } }] })
  }
  try {
    const g = await runVisionChain({ GEMINI_API_KEY: 'test', DB: db, AI: cfAI }, 'data:image/jpeg;base64,AAAA', 'Transcribe every line')
    ok(g.text.includes('Elaichi 2 pkt') && /gemini:gemini-3.5-flash-lite/.test(g.model) && /verify:/.test(g.model), 'gemini primary two-pass, got ' + g.model + ' ' + g.text)
    ok(geminiCalls.length === 2 && geminiCalls[0][0].includes('models/gemini-3.5-flash-lite:generateContent'), 'gemini model endpoint called twice')
    // failure -> Cloudflare fallback
    globalThis.fetch = async () => Response.json({ error: { message: 'quota' } }, { status: 429 })
    const fb = await runVisionChain({ GEMINI_API_KEY: 'test', DB: db, AI: cfAI }, 'data:image/jpeg;base64,AAAA', 'x')
    ok(/Cloudflare fallback/.test(fb.text), 'gemini failure falls back to Cloudflare chain')
    // no key -> no Gemini call
    let called = false
    globalThis.fetch = async () => { called = true; return Response.json({}) }
    const nk = await runVisionChain({ DB: db, AI: cfAI }, 'data:image/jpeg;base64,AAAA', 'x')
    ok(!called && /Cloudflare fallback/.test(nk.text), 'no gemini key -> Cloudflare only')
    // health shape via worker fetch
    const h = await (await worker.fetch(new Request('https://w/health'), { DB: db, AI: cfAI })).json()
    ok(h.gemini_configured === false && h.version === '2027-01-01-gemini-3.5-flash-lite' && h.gemini_vision_model === 'gemini-3.5-flash-lite', 'health gemini_configured false until key added')
    const h2 = await (await worker.fetch(new Request('https://w/health'), { DB: db, AI: cfAI, GEMINI_API_KEY: 'x' })).json()
    ok(h2.gemini_configured === true && /gemini-vision/.test(h2.ai_provider), 'health gemini configured with key')
  } finally { globalThis.fetch = realF }
  console.log(pass + ' checks passed (with gemini vision)')
}

// 2027-01-01 Gemini re-read regression: header row matched Chalk, pickle/
// ketchup/Harpic missing, elaichi read FLACHI, paper glass quantity split.
import { isHeaderLine, missingSerials, unionTranscriptions, reconcileWithSource } from './src/index.js'
{
  ok(isHeaderLine('S.No Particulars Qty Unit') && isHeaderLine('Sl No Item Name Quantity') && isHeaderLine('Item Quantity Unit'), 'table headers detected')
  ok(!isHeaderLine('Sugar 5 kg') && !isHeaderLine('Paper glass 2 pkt'), 'real items not headers')
  const sample = ['S.No Particulars Qty',
    '1. Sugar 5 kg','2. Taj Mahal tea 2 pkt','3. Coffee 1 pkt','4. FLACHI 1 pkt',
    '5. Pickle 2 pkt','6. Ketchup 2 nos','7. Paper glass','2 pkt',
    '8. Harpic 2 nos','9. Vim gel 1 litre','10. Tissue roll 5 nos'].join('\n')
  const rows = parseOrder(sample)
  ok(rows.length === 10, 'header dropped, 10 rows, got ' + rows.length + ' ' + JSON.stringify(rows.map(r => r.customer_text)))
  ok(!rows.some(r => /chalk|particulars|s\.no/i.test(r.customer_text + r.item)), 'no header/Chalk row')
  const find = t => rows.find(r => r.customer_text.toLowerCase().includes(t))
  ok(find('flachi').item === 'ELAICHI' && find('flachi').status === 'Needs confirmation', 'FLACHI -> ELAICHI Needs confirmation')
  ok(find('pickle').item === 'PICKLE' && find('ketchup').item === 'KISSAN KETCHUP', 'pickle/ketchup rows present')
  ok(/harpic/i.test(find('harpic').item), 'Harpic row present')
  ok(find('paper glass').qty === 2 && find('paper glass').unit === 'pkt', 'split paper-glass quantity merged')
  ok(find('coffee') && find('coffee').qty === 1, 'coffee row present')
  // Serial gap detection + union never shrinks + recovery merge
  ok(JSON.stringify(missingSerials('1. Sugar 5 kg\n2. Tea 2 pkt\n4. Pickle 1 pkt\n7. Harpic 2 nos')) === '[3,5,6]', 'missing serials detected')
  ok(missingSerials(sample).length === 0, 'complete sequence no gaps')
  const union = unionTranscriptions('1. Sugar 5 kg\n2. Tea 2 pkt\n4. Pickle 1 pkt', '1. Sugar 5 kg\n2. Tea 2 pkt')
  ok(/Pickle/.test(union), 'verify pass cannot shrink transcription')
  const recovered = unionTranscriptions(union, '3. Ketchup 2 nos')
  ok(recovered.split('\n').length === 4 && missingSerials(recovered).length === 0, 'recovery rows merged by serial in order')
  // AI parse dropping rows -> reconciliation restores them
  const aiDropped = rows.filter(r => !/pickle|ketchup|harpic/i.test(r.customer_text))
  const reconciled = reconcileWithSource(aiDropped, sample)
  ok(reconciled.length === 10 && reconciled.some(r => /pickle/i.test(r.customer_text)) && reconciled.some(r => /harpic/i.test(r.customer_text)), 'dropped AI rows restored, got ' + reconciled.length)
  // Gemini chain with gaps triggers recovery pass (3rd call) and logs model
  const realF = globalThis.fetch
  let call = 0
  globalThis.fetch = async (url, opts) => {
    call++
    const prompt = JSON.parse(opts.body).contents[0].parts[0].text
    const text = /missed in transcription/.test(prompt) ? '3. Pickle 2 pkt'
      : /verifying/.test(prompt) ? '1. Sugar 5 kg\n2. Tea 2 pkt\n4. Harpic 2 nos'
      : '1. Sugar 5 kg\n2. Tea 2 pkt\n4. Harpic 2 nos'
    return Response.json({ candidates: [{ content: { parts: [{ text }] } }] })
  }
  try {
    const db = { prepare: () => ({ bind: () => ({ run: async () => ({}) }) }) }
    const g = await runVisionChain({ GEMINI_API_KEY: 'test', DB: db, AI: { run: async () => ({ response: 'cf' }) } }, 'data:image/jpeg;base64,AAAA', 'Transcribe')
    ok(call === 3 && /recover:3/.test(g.model), 'missing serial triggers Gemini recovery pass, calls=' + call + ' model=' + g.model)
    ok(/3\. Pickle 2 pkt/.test(g.text) && g.missing_serials.length === 0, 'recovered pickle line in transcription')
  } finally { globalThis.fetch = realF }
  console.log(pass + ' checks passed (with enumerated Gemini regression)')
}

// 2027-01-01 urgent: Rows Count spurious, qty scrambling, Gemini fallback reason visible, lite retry.
import { extractQtyUnit } from './src/index.js'
{
  ok(parseOrder('Rows Count: 25\nSugar 5 pkt\nHarpic 2 nos').length===2,'Rows Count meta-line not a row')
  ok(parseOrder('Total rows: 16\nSugar 5 pkt').length===1,'Total rows not a row')
  ok(extractQtyUnit('Origami Tissue Roll 4 in 1 10 Pkt').qty===10,'qty last match tissue 10 not 4')
  ok(extractQtyUnit('Water 250 ML 1 Case').qty===1 && extractQtyUnit('Water 250 ML 1 Case').unit==='case','water qty 1 case not 250')
  ok(extractQtyUnit('TEADIPS BAG TAJMAHAL 100PKT 1 box').qty===1,'pack spec 100pkt not qty')
  const rows=parseOrder('Godrej Aer room spray 2 nos\nAer matic 2 nos\nHarpic 2 nos')
  ok(rows.length===3,'distinct rows same qty not deduped away, got '+rows.length)
  // AI scrambled qty overridden by customer line
  const db={prepare:()=>({all:async()=>({results:[]}),bind:()=>({run:async()=>({})})})}
  const aiEnv2={DB:db,AI:{run:async()=>({response:JSON.stringify([
    {customer_text:'Face tissue 15 box',item:'ORIGAMI TISSUE BOX',subcategory:'',qty:2,unit:'box',question:''},
    {customer_text:'Washroom tissue 2 box',item:'Toilet Tissue Roll',subcategory:'',qty:15,unit:'box',question:''}])})}}
  const parsed=await parseOrderAI(aiEnv2,'Face tissue 15 box\nWashroom tissue 2 box')
  ok(parsed.find(r=>/face/i.test(r.customer_text)).qty===15 && parsed.find(r=>/washroom/i.test(r.customer_text)).qty===2,'AI swapped quantities corrected from customer lines')
  // Gemini primary 429 -> lite succeeds, reason surfaced
  const realF=globalThis.fetch
  globalThis.fetch=async(url)=>{
    if(String(url).includes('gemini-3.6-flash')) return Response.json({candidates:[{content:{parts:[{text:'1. Sugar 5 pkt\n2. Harpic 2 nos'}]}}]})
    if(String(url).includes('gemini-3.5-flash-lite:')) return Response.json({error:{status:'RESOURCE_EXHAUSTED',message:'quota exceeded'}},{status:429})
    return Response.json({candidates:[{content:{parts:[{text:'1. Sugar 5 pkt\n2. Harpic 2 nos'}]}}]})
  }
  try{
    const g=await runVisionChain({GEMINI_API_KEY:'t',DB:db,AI:{run:async()=>({response:'cf line 1 nos'})}},'data:image/jpeg;base64,AAAA','Transcribe')
    ok(/gemini-3\.6-flash/.test(g.model) && /RESOURCE_EXHAUSTED/.test(g.fallback_reason||''),'lite retry succeeds + primary error visible: '+g.model+' | '+g.fallback_reason)
    // both fail -> Cloudflare + reason
    globalThis.fetch=async()=>Response.json({error:{status:'RESOURCE_EXHAUSTED',message:'quota exceeded'}},{status:429})
    const fb=await runVisionChain({GEMINI_API_KEY:'t',DB:db,AI:{run:async()=>({response:'cf line 1 nos'})}},'data:image/jpeg;base64,AAAA','x')
    ok(/cf line/.test(fb.text) && /Gemini failed/.test(fb.fallback_reason||'') && /429/.test(fb.fallback_reason),'CF fallback carries exact Gemini reason')
  } finally { globalThis.fetch=realF }
  console.log(pass+' checks passed (with urgent fallback/qty/buttons backend)')
}

// 2027-01-01: gemini-2.5-* 404 for new users -> 3.5-flash-lite; meta prose guard.
import { GEMINI_VISION_MODEL_DEFAULT, GEMINI_VISION_FALLBACK_DEFAULT, VISION_PROMPT } from './src/index.js'
{
  ok(GEMINI_VISION_MODEL_DEFAULT==='gemini-3.5-flash-lite','primary model 3.5-flash-lite')
  ok(GEMINI_VISION_FALLBACK_DEFAULT==='gemini-3.6-flash','fallback model 3.6-flash')
  ok(/ONLY the numbered item lines/.test(VISION_PROMPT) && /NEVER write the count/.test(VISION_PROMPT),'prompt: only item lines, no count prose')
  const meta=['Highest Serial Number: 16','Rows: 16','Verification: all rows present','Serial sequence 1-16, no gaps','Row count matches the highest serial','Total count: 16','16. Harpic 2 nos','Sugar 5 pkt'].join('\n')
  const cleaned=cleanOrderText(meta,true)
  ok(!/Highest|Verification|Serial sequence|Row count|Rows:|Total count/.test(cleaned),'meta/count prose dropped: '+cleaned)
  ok(/Harpic/.test(cleaned)&&/Sugar/.test(cleaned),'real rows survive meta guard')
  ok(parseOrder(meta).length===2,'meta lines never become rows')
  console.log(pass+' checks passed (with gemini 3.5 model + meta guard)')
}
