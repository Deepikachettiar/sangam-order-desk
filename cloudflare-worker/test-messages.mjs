// Messages inbox tests: chat list/thread merge, unread, 24h window guard,
// outgoing storage, no full phone exposure. Run: node cloudflare-worker/test-messages.mjs
import worker, { chatPreview, windowOpen } from './src/index.js'
let pass = 0
const ok = (c, n) => { if (!c) { console.error('FAIL', n); process.exitCode = 1 } else { pass++; console.log('ok', n) } }

ok(chatPreview('image', '[image order] Sugar 5 pkt\nTea 1 box').startsWith('📷 Photo'), 'photo preview')
ok(chatPreview('audio', '[audio received]').includes('Voice'), 'voice preview')
ok(windowOpen(new Date(Date.now() - 3600e3).toISOString().replace('T', ' ').slice(0, 19)), 'window open 1h ago')
ok(!windowOpen(new Date(Date.now() - 25 * 3600e3).toISOString().replace('T', ' ').slice(0, 19)), 'window closed 25h ago')
ok(!windowOpen(''), 'window closed no incoming')

const now = new Date().toISOString().replace('T', ' ').slice(0, 19)
const old = new Date(Date.now() - 30 * 3600e3).toISOString().replace('T', ' ').slice(0, 19)
const stored = []
const env = {
  DASHBOARD_KEY: 'test-key', WHATSAPP_TOKEN: 'tok', WHATSAPP_PHONE_ID: 'pid',
  DB: {
    batch: async () => [],
    prepare(sql) {
      const q = sql.replace(/\s+/g, ' ')
      return {
        bind(...args) { this.args = args; return this },
        async all() {
          if (q.includes('FROM sender_codes') && q.includes('last_read')) return { results: [
            { code: 'CUST-001', label: 'Acme', branch: 'MG Road', person: '', sender_last4: '1234', last_read: 1 },
            { code: 'CUST-002', label: 'Beta', branch: '', person: '', sender_last4: '5678', last_read: 0 }] }
          if (q.includes('FROM inbox') && q.includes('customer_code')) return { results: [
            { id: 2, kind: 'image', body: '[image order] Sugar 5 pkt', created_at: now, customer_code: 'CUST-001' },
            { id: 1, kind: 'text', body: 'hi', created_at: old, customer_code: 'CUST-001' },
            { id: 3, kind: 'text', body: 'old order', created_at: old, customer_code: 'CUST-002' }] }
          if (q.includes('FROM chat_messages') && q.includes('ORDER BY id DESC')) return { results: [
            { id: 9, customer_code: 'CUST-001', kind: 'text', body: 'auto reply', delivery_status: 'delivered', created_at: now }] }
          if (q.includes('FROM inbox') && q.includes("kind!='status'") && q.includes('ORDER BY id ASC')) return { results: [
            { id: 1, kind: 'text', body: 'hi', raw_json: JSON.stringify({ from: '919999991234', type: 'text' }), created_at: old },
            { id: 2, kind: 'image', body: '[image order] Sugar 5 pkt', raw_json: JSON.stringify({ from: '919999991234', type: 'image', image: { id: 'm1', caption: 'order' } }), created_at: now }] }
          if (q.includes("kind='status'")) return { results: [{ message_id: 'wamid.1:read', body: '[delivery read]' }] }
          if (q.includes('FROM chat_messages') && q.includes('customer_code=?')) return { results: [
            { id: 9, kind: 'text', body: 'auto reply', wa_message_id: 'wamid.1', delivery_status: 'sent', source: 'auto', created_at: now }] }
          return { results: [] }
        },
        async first() {
          if (q.includes('FROM sender_codes WHERE code=?')) return this.args[0] === 'CUST-001'
            ? { code: 'CUST-001', label: 'Acme', branch: 'MG Road', person: '', sender: '919999991234', sender_last4: '1234' }
            : { code: 'CUST-002', label: 'Beta', branch: '', person: '', sender: '919999995678', sender_last4: '5678' }
          if (q.includes('MAX(created_at)')) return { t: this.args[0].endsWith('1234') ? now : old }
          if (q.includes('MAX(inbox.id)')) return { m: 2 }
          if (q.includes('SELECT code FROM sender_codes')) return { code: 'CUST-001' }
          return null
        },
        async run() { if (q.includes('INSERT OR IGNORE INTO chat_messages')) stored.push(this.args); return { meta: { last_row_id: 10, changes: 1 } } }
      }
    }
  }
}
const H = { 'x-dashboard-key': 'test-key', 'content-type': 'application/json' }
ok((await worker.fetch(new Request('https://w/api/chats'), env)).status === 401, 'chats no-auth 401')
const list = await (await worker.fetch(new Request('https://w/api/chats', { headers: H }), env)).json()
ok(list.chats.length === 2 && list.chats[0].code === 'CUST-001', 'chat list sorted latest first')
ok(list.chats[0].unread === 1, 'unread counts incoming after last_read')
ok(list.chats[0].window_open === true && list.chats[1].window_open === false, 'window flags per chat')
ok(!JSON.stringify(list).includes('91999999'), 'no full phone in chat list')

const thread = await (await worker.fetch(new Request('https://w/api/chats/CUST-001/messages', { headers: H }), env)).json()
ok(thread.messages.length === 3, 'thread merges incoming + outgoing backfill')
ok(thread.messages[1].kind === 'image' && thread.messages[1].has_media && thread.messages[1].caption === 'order', 'photo bubble media+caption')
ok(thread.messages[2].direction === 'out' && thread.messages[2].delivery_status === 'read', 'delivery status from status rows')
ok(!JSON.stringify(thread).includes('91999999'), 'no full phone in thread')

const realFetch = globalThis.fetch
globalThis.fetch = async () => Response.json({ messages: [{ id: 'wamid.2' }] })
try {
  const sent = await worker.fetch(new Request('https://w/api/chats/CUST-001/reply', { method: 'POST', headers: H, body: JSON.stringify({ text: 'Namaste, confirmed' }) }), env)
  const sd = await sent.json()
  ok(sent.status === 200 && sd.message.delivery_status === 'sent', 'reply inside window sent')
  ok(stored.length === 1 && stored[0].includes('Namaste, confirmed'), 'outgoing reply stored in chat_messages')
  const closed = await worker.fetch(new Request('https://w/api/chats/CUST-002/reply', { method: 'POST', headers: H, body: JSON.stringify({ text: 'hello' }) }), env)
  ok(closed.status === 409 && (await closed.json()).template_required === true, 'reply outside 24h blocked template_required')
} finally { globalThis.fetch = realFetch }
console.log(pass + ' messages checks passed')
