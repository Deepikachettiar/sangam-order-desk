// Dashboard data loading that can never hang the UI forever.
// Every fetch has a timeout, and inbox/orders load independently:
// one slow or failing endpoint must not block the whole app.

export async function fetchWithTimeout(fetchFn, url, options = {}, timeoutMs = 12000) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    return await fetchFn(url, { ...options, signal: controller.signal })
  } catch (e) {
    if (e && e.name === 'AbortError') throw new Error('Request timed out after ' + Math.round(timeoutMs / 1000) + 's: ' + url)
    throw e
  } finally {
    clearTimeout(timer)
  }
}

async function loadList(fetchFn, url, headers, label, timeoutMs) {
  const r = await fetchWithTimeout(fetchFn, url, { headers }, timeoutMs)
  if (r.status === 401) return { label, unauthorised: true, error: label + ' unauthorised (401)' }
  if (!r.ok) return { label, error: label + ' failed (HTTP ' + r.status + ')' }
  const data = await r.json().catch(() => null)
  if (!Array.isArray(data)) return { label, error: label + ' returned unexpected data' }
  return { label, rows: data }
}

// Returns { inbox, orders, errors, unauthorised, okCount }.
// inbox/orders are null when that endpoint failed, so the caller keeps
// whatever it already has and shows an error/retry banner instead of hanging.
export async function loadDashboardData(fetchFn, apiBase, headers, timeoutMs = 12000) {
  const settled = await Promise.allSettled([
    loadList(fetchFn, apiBase + '/api/inbox', headers, 'Inbox', timeoutMs),
    loadList(fetchFn, apiBase + '/api/orders', headers, 'Orders', timeoutMs)
  ])
  const results = settled.map((s, i) => s.status === 'fulfilled'
    ? s.value
    : { label: i === 0 ? 'Inbox' : 'Orders', error: (i === 0 ? 'Inbox' : 'Orders') + ' could not load: ' + (s.reason?.message || s.reason) })
  const errors = results.filter(r => r.error).map(r => r.error)
  return {
    inbox: results[0].rows ?? null,
    orders: results[1].rows ?? null,
    errors,
    unauthorised: results.every(r => r.unauthorised),
    okCount: results.filter(r => r.rows).length
  }
}
