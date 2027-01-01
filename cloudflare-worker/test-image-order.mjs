// Image-order regression tests: tissue near-neighbours, original line order,
// media endpoint CORS/error behaviour. Run: node cloudflare-worker/test-image-order.mjs
import worker, { parseOrder, applyTissueGuard, orderLinesBySource } from './src/index.js'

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

console.log(pass + ' checks passed')
