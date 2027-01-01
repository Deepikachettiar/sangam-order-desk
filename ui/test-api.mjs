import assert from 'node:assert'
import { fetchWithTimeout, loadDashboardData } from './src/api.js'

const ok = rows => ({ ok: true, status: 200, json: async () => rows })
const hang = (url, opts) => new Promise((_, reject) => {
  opts.signal.addEventListener('abort', () => { const e = new Error('aborted'); e.name = 'AbortError'; reject(e) })
})

// 1. Hanging fetch times out instead of hanging forever
await assert.rejects(fetchWithTimeout(hang, 'https://x/api/inbox', {}, 50), /timed out/)

// 2. Inbox hangs, orders succeed -> partial data + error, resolves promptly
let t0 = Date.now()
let r = await loadDashboardData((url, opts) => url.endsWith('/api/inbox') ? hang(url, opts) : Promise.resolve(ok([{ id: 1 }])), 'https://x', {}, 80)
assert.equal(r.inbox, null); assert.deepEqual(r.orders, [{ id: 1 }]); assert.equal(r.okCount, 1)
assert.match(r.errors[0], /Inbox could not load.*timed out/); assert.ok(Date.now() - t0 < 2000)

// 3. Both fail (network reject) -> errors, no throw, not unauthorised
r = await loadDashboardData(() => Promise.reject(new Error('network down')), 'https://x', {}, 80)
assert.equal(r.okCount, 0); assert.equal(r.errors.length, 2); assert.equal(r.unauthorised, false)

// 4. Both 401 -> unauthorised (session expired path)
r = await loadDashboardData(() => Promise.resolve({ ok: false, status: 401, json: async () => ({}) }), 'https://x', {}, 80)
assert.equal(r.unauthorised, true); assert.equal(r.okCount, 0)

// 5. HTTP 500 on one, ok on other -> partial
r = await loadDashboardData(url => Promise.resolve(url.endsWith('/api/orders') ? { ok: false, status: 500, json: async () => ({}) } : ok([])), 'https://x', {}, 80)
assert.deepEqual(r.inbox, []); assert.equal(r.orders, null); assert.match(r.errors[0], /Orders failed \(HTTP 500\)/)

// 6. Non-array payload -> error, not a crash
r = await loadDashboardData(() => Promise.resolve(ok({ error: 'x' })), 'https://x', {}, 80)
assert.equal(r.okCount, 0); assert.match(r.errors[0], /unexpected data/)

console.log('All dashboard loading tests passed')
