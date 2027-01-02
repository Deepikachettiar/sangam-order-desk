import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './style.css'
import { fetchWithTimeout, loadDashboardData } from './api.js'

const API = 'https://sangam-order-desk.deepika28226.workers.dev'
const STATUSES = ['New','Needs confirmation','Confirmed','Packing','Billed','Delivered','Cancelled']

// Loading placeholder shown instead of a blank area while a tab's data loads.
function Skeleton({ label = 'Loading…', rows = 3 }) {
  return (<div className="card" role="status" aria-live="polite">
    <p className="meta"><span className="spinner spinner-sm" aria-hidden="true" /> {label}</p>
    {Array.from({ length: rows }).map((_, i) => <div key={i} className={'skel' + (i % 2 ? ' skel-short' : '')} aria-hidden="true" />)}
  </div>)
}
// 688 catalogue <option>s: memoised so typing in review rows doesn't re-render them.
const CatalogueDatalist = React.memo(function CatalogueDatalist({ items }) {
  return <datalist id="catalogueNames">{items.map((x, i) => <option key={i} value={x.name} />)}</datalist>
})

// Centered pop-up dialog (Deepika asked for a message pop-up, not an inline
// form). Accessible: role=dialog/aria-modal, labelled title, autofocus,
// Tab stays inside, Esc / backdrop click / X close, focus returns to opener.
function Modal({ title, subtitle, onClose, busy, children }) {
  const boxRef = useRef(null)
  useEffect(() => {
    const opener = document.activeElement
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const box = boxRef.current
    const first = box && box.querySelector('input:not([type=hidden]), select, textarea, button:not(.modal-x)')
    if (first) first.focus(); else if (box) box.focus()
    const onKey = e => {
      if (e.key === 'Escape' && !busy) { e.preventDefault(); onClose() }
      if (e.key === 'Tab' && box) {
        const els = [...box.querySelectorAll('input, select, textarea, button, a[href]')].filter(el => !el.disabled && el.offsetParent !== null)
        if (!els.length) return
        const firstEl = els[0], lastEl = els[els.length - 1]
        if (e.shiftKey && document.activeElement === firstEl) { e.preventDefault(); lastEl.focus() }
        else if (!e.shiftKey && document.activeElement === lastEl) { e.preventDefault(); firstEl.focus() }
      }
    }
    document.addEventListener('keydown', onKey, true)
    return () => { document.removeEventListener('keydown', onKey, true); document.body.style.overflow = prevOverflow; if (opener && opener.focus) opener.focus() }
  }, [busy])
  return (
    <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget && !busy) onClose() }}>
      <div className="modal-box" role="dialog" aria-modal="true" aria-labelledby="modal-title" ref={boxRef} tabIndex={-1}>
        <button type="button" className="modal-x" aria-label="Close pop-up" disabled={busy} onClick={onClose}>✕</button>
        <h3 id="modal-title" className="modal-title">{title}</h3>
        {subtitle && <p className="meta modal-subtitle">{subtitle}</p>}
        {children}
      </div>
    </div>
  )
}

function App() {
  const [key, setKey] = useState('')
  const [session, setSession] = useState(() => { const t = localStorage.getItem('sangamSession') || ''; const exp = Number(localStorage.getItem('sangamSessionExp') || 0); return t && exp > Date.now() ? t : '' })
  const [system, setSystem] = useState(null)
  const [loggedIn, setLoggedIn] = useState(false)
  const [loading, setLoading] = useState(!!(localStorage.getItem('sangamSession') || localStorage.getItem('sangamKey')))
  const [tab, setTab] = useState('queue')
  const [inbox, setInbox] = useState([])
  const [orders, setOrders] = useState([])
  const [filter, setFilter] = useState('All')
  const [review, setReview] = useState(null)
  const [lines, setLines] = useState([])
  const [toast, setToast] = useState('')
  const [loadError, setLoadError] = useState('')
  const [busy, setBusy] = useState('')
  const [photo, setPhoto] = useState(null)
  const [rereading, setRereading] = useState(null)
  const [reviewBanner, setReviewBanner] = useState('')
  const [companyForm, setCompanyForm] = useState(null) // {name, branch, error, saving}
  const [catalogueForm, setCatalogueForm] = useState(null) // {row, name, category, unit, aliases, rate, error, saving} — shown as pop-up modal
  const [reviewError, setReviewError] = useState('')
  const [waConfirm, setWaConfirm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [items, setItems] = useState([])
  const [search, setSearch] = useState('')
  const [refreshing, setRefreshing] = useState(false) // background poll/manual refresh: keep content, show subtle bar
  const [hasLoaded, setHasLoaded] = useState(false) // first dashboard data arrived (vs still loading)
  const [catalogueLoading, setCatalogueLoading] = useState(false)
  const [catalogueError, setCatalogueError] = useState('')
  const [catLimit, setCatLimit] = useState(100) // catalogue renders in pages, not 688 cards at once
  const [systemLoading, setSystemLoading] = useState(false)
  const [systemError, setSystemError] = useState('')
  const [loginBusy, setLoginBusy] = useState(false)
  const [dateFilter, setDateFilter] = useState('All')
  const [chats, setChats] = useState(null) // null = not loaded yet (skeleton, never blank)
  const [chatsError, setChatsError] = useState('')
  const [chatSearch, setChatSearch] = useState('')
  const [activeChat, setActiveChat] = useState('')
  const [thread, setThread] = useState(null)
  const [threadLoading, setThreadLoading] = useState(false)
  const [threadError, setThreadError] = useState('')
  const [replyText, setReplyText] = useState('')
  const [replySending, setReplySending] = useState(false)
  const [voiceUrls, setVoiceUrls] = useState({})
  const [transcripts, setTranscripts] = useState({})
  const threadEndRef = useRef(null)
  const chatBodyRef = useRef(null)
  const [photoThumbs, setPhotoThumbs] = useState({})
  const [customDate, setCustomDate] = useState('')
  const lastSeen = useRef(parseInt(localStorage.getItem('sangamLastSeen') || '0'))
  const catalogueLoaded = useRef(false)
  const loadInFlight = useRef(false)

  const headers = () => session ? { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + session } : { 'Content-Type': 'application/json', 'x-dashboard-key': key }
  const labels = {}
  inbox.forEach(x => { if (x.customer_code && x.customer_label) labels[x.customer_code] = x.customer_label.replace(/company name\s*:\s*/i,'').split(/\s*[-—]\s*branch\s*:\s*/i)[0].trim() + (x.customer_branch ? ' — ' + x.customer_branch.replace(/branch\s*:\s*/i,'') : '') })
  const processedMax = {}
  orders.forEach(o => { processedMax[o.customer_code] = Math.max(processedMax[o.customer_code] || 0, o.last_inbox_id || 0) })
  const openOrder = code => orders.find(o => o.customer_code === code && !['Billed','Delivered','Cancelled'].includes(o.workflow_status || 'New'))

  // Inbox and orders load independently with timeouts (see api.js).
  // A slow/failing endpoint shows an error banner with Retry and the
  // navigation shell — it must never leave the app on "Loading…" forever.
  async function loadAll() {
    if (loadInFlight.current) return false
    loadInFlight.current = true
    setRefreshing(true)
    try {
      const r = await loadDashboardData(fetch, API, headers())
      if (r.unauthorised) {
        localStorage.removeItem('sangamSession'); localStorage.removeItem('sangamSessionExp')
        setSession(''); setLoggedIn(false); setLoadError('')
        setToast('Session expired or wrong password — please login again')
        return false
      }
      if (r.inbox) setInbox(r.inbox)
      if (r.orders) setOrders(r.orders)
      setLoggedIn(true)
      setLoadError(r.errors.length ? 'Some data could not load (' + r.errors.join('; ') + '). Check your internet, then Retry.' : '')
      if (r.okCount > 0) { setHasLoaded(true); deferCatalogue() }
      const rows = r.inbox || []
      const fresh = rows.filter(x => x.kind !== 'status' && x.id > lastSeen.current)
      if (fresh.length && loggedIn) {
        setToast('New order from ' + (labels[fresh[0].customer_code] || fresh[0].customer_code))
        if ('Notification' in window && Notification.permission === 'granted')
          new Notification('New Sangam order', { body: 'Message from ' + (labels[fresh[0].customer_code] || fresh[0].customer_code) })
      }
      return r.okCount > 0
    } catch (e) {
      setLoggedIn(true); setHasLoaded(true)
      setLoadError('Orders could not load (' + (e.message || e) + '). Check your internet, then Retry.')
      return false
    } finally {
      loadInFlight.current = false
      setRefreshing(false)
      setLoading(false)
    }
  }
  useEffect(() => { (async () => {
    if (session) { loadAll(); return }
    const old = localStorage.getItem('sangamKey')
    if (!old) { setLoading(false); return }
    try {
      const r = await fetchWithTimeout(fetch, API + '/api/session', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: old }) })
      if (r.ok) { const d = await r.json(); localStorage.setItem('sangamSession', d.token); localStorage.setItem('sangamSessionExp', String(Date.parse(d.expires_at))); localStorage.removeItem('sangamKey'); setSession(d.token) }
      else { setLoading(false); setToast('Session expired — please login again') }
    } catch { setLoading(false); setToast('Could not reach the server — check internet and login again') }
  })() }, [])
  useEffect(() => { if (session && !loggedIn) loadAll() }, [session])
  useEffect(() => { if (!loggedIn) return; const t = setInterval(() => { if (!document.hidden) loadAll() }, 15000); return () => clearInterval(t) }, [loggedIn, session])

  // Catalogue loads once when the dashboard opens; the 15s poll refreshes only inbox/orders.
  // Reload happens only on explicit Refresh or after adding an item.
  // Catalogue (688 items) is non-critical for first paint: fetch it in idle
  // time after orders are on screen, never blocking the loading screen.
  function deferCatalogue() {
    if (catalogueLoaded.current) return
    const run = () => loadCatalogue()
    if ('requestIdleCallback' in window) requestIdleCallback(run, { timeout: 3000 })
    else setTimeout(run, 800)
  }
  async function loadCatalogue(force = false) {
    if (catalogueLoaded.current && !force) return
    catalogueLoaded.current = true
    setCatalogueLoading(true); setCatalogueError('')
    try { const r = await fetchWithTimeout(fetch, API + '/api/items', { headers: headers() }, 20000); if (r.ok) { const rows = await r.json(); if (Array.isArray(rows)) setItems(rows); else { catalogueLoaded.current = false; setCatalogueError('Catalogue returned unexpected data — Retry.') } } else { catalogueLoaded.current = false; setCatalogueError('Catalogue could not load (HTTP ' + r.status + ') — Retry.') } }
    catch (e) { catalogueLoaded.current = false; setCatalogueError('Catalogue could not load (' + (e.message || e) + '). Check internet, then Retry.') }
    finally { setCatalogueLoading(false) }
  }
  async function login(e) {
    e.preventDefault(); if (loginBusy) return; setLoginBusy(true)
    let r
    try { r = await fetchWithTimeout(fetch, API + '/api/session', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key }) }) }
    catch { setLoginBusy(false); setToast('Could not reach the server — check internet and try again'); return }
    if (!r.ok) { setLoginBusy(false); setToast('Wrong password'); return }
    const d = await r.json(); localStorage.setItem('sangamSession', d.token); localStorage.setItem('sangamSessionExp', String(Date.parse(d.expires_at))); localStorage.removeItem('sangamKey'); setSession(d.token); setKey(''); setLoginBusy(false); setLoading(true)
    if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission()
  }
  function logout() { localStorage.removeItem('sangamKey'); localStorage.removeItem('sangamSession'); localStorage.removeItem('sangamSessionExp'); location.reload() }
  async function loadSystem() {
    setSystemLoading(true); setSystemError('')
    try { const r = await fetchWithTimeout(fetch, API + '/api/admin/status', { headers: headers() }, 20000); if (r.ok) setSystem(await r.json()); else setSystemError('System status could not load (HTTP ' + r.status + ') — Refresh status to retry.') }
    catch (e) { setSystemError('System status could not load (' + (e.message || e) + '). Check internet, then Refresh status.') }
    finally { setSystemLoading(false) }
  }
  async function downloadBackup() { const r = await fetch(API + '/api/admin/export', { method: 'POST', headers: headers() }); if (!r.ok) return alert('Backup failed'); const a = document.createElement('a'); a.href = URL.createObjectURL(await r.blob()); a.download = 'sangam-order-desk-backup-' + new Date().toISOString().slice(0,10) + '.json'; a.click() }

  // Photo opens in an in-page viewer: window.open after an async fetch is
  // eaten by popup blockers, which made View photo look dead.
  async function viewPhoto(id) {
    setPhoto({ loading: true })
    try {
      const r = await fetchWithTimeout(fetch, API + '/api/media/' + id, { headers: headers() }, 20000)
      if (!r.ok) { const d = await r.json().catch(() => ({})); setPhoto({ error: 'Photo could not load' + (d.error ? ': ' + d.error : ' (HTTP ' + r.status + ')') + '. The WhatsApp media may have expired — ask the customer to resend, or check the original chat.' }); return }
      const blob = await r.blob()
      if (!blob.size) { setPhoto({ error: 'Photo came back empty — the WhatsApp media may have expired. Ask the customer to resend.' }); return }
      setPhoto({ url: URL.createObjectURL(blob) })
    } catch (e) { setPhoto({ error: 'Photo could not load (' + (e.message || e) + '). Check internet and try again.' }) }
  }
  async function openCustomer(code, rows) {
    setBusy(code); setTab('review'); setReview({ code, text: 'Reading order…', inboxId: null, open: openOrder(code) }); setLines([])
    const orderRows = rows.filter(x => ['text','image','document'].includes(x.kind))
    const fresh = orderRows.filter(x => x.id > (processedMax[code] || 0))
    const use = fresh.length ? fresh : orderRows.slice(0, 1)
    const clean = b => String(b || '').replace(/^\[image order\]\s*/i, '').replace(/\[(?:image|document|audio|voice|video|message)(?: with caption)?\s*(?:received)?\s*[-—]\s*(?:human check|image reading failed, check photo)(?:\s*-\s*media id stored)?\]\s*/gi, '').replace(/^\[image with caption[^\]]*\]\s*/i, '').trim()
    const text = use.map(x => clean(x.body)).reverse().join('\n')
    let r
    try { r = await fetchWithTimeout(fetch, API + '/api/parse', { method: 'POST', headers: headers(), body: JSON.stringify({ customer: code, text }) }, 60000) }
    catch (e) { setBusy(''); setReview({ code, text, inboxId: use[0]?.id, open: openOrder(code), photoIds: use.filter(x => x.kind === 'image' || x.kind === 'document').map(x => x.id) }); setReviewBanner('Order reading failed (' + (e.message || e) + '). Check internet and Open order again, or use Add item to type items manually.'); return }
    setBusy(''); setLines([...new Map((await r.json()).map(l => [(l.customer_text||'').toLowerCase().replace(/s\b/g,'').replace(/\s+/g,' ').trim() + '|' + l.item + l.qty + l.unit, l])).values()]); setReview({ code, text, inboxId: use[0]?.id, open: openOrder(code), photoIds: use.filter(x => x.kind === 'image' || x.kind === 'document').map(x => x.id), imageFailed: use.some(x => /image reading failed|human check|media id stored/i.test(x.body || '')) }); setTab('review')
    lastSeen.current = Math.max(0, ...inbox.map(x => x.id)); localStorage.setItem('sangamLastSeen', String(lastSeen.current))
  }
  async function rereadPhoto(code, id, existingText = '') {
    setRereading(id); setReviewBanner('Reading photo again… this can take up to ~90 seconds (two-pass reading).'); setTab('review')
    if (!review || review.code !== code) { setReview({ code, text: existingText, inboxId: id, open: openOrder(code), photoIds: [id], imageFailed: true }); setLines([]) }
    try {
      const r = await fetchWithTimeout(fetch, API + '/api/reread-image', { method: 'POST', headers: headers(), body: JSON.stringify({ inbox_id: id, customer: code, existing_text: existingText }) }, 150000)
      const d = await r.json().catch(() => ({}))
      if (!r.ok) { setReviewBanner('Image reading failed — check photo. ' + (d.error || ('HTTP ' + r.status)) + ' Use View photo and type items manually, or try Re-read photo again.'); if (Array.isArray(d.lines) && d.lines.length) setLines(d.lines); setReview(prev => ({ ...(prev || { code }), code, inboxId: id, photoIds: [...new Set([...(prev?.photoIds || []), id])], imageFailed: true })); return }
      setLines(d.lines || []); setReview(prev => ({ ...(prev || {}), code, text: d.text || '', inboxId: id, open: openOrder(code), photoIds: [...new Set([...(prev?.photoIds || []), id])], imageFailed: false }))
      setReviewBanner('Photo read again — ' + (d.lines || []).length + ' rows below, in photo order' + (d.vision_model ? ' (read by ' + d.vision_model + ')' : '') + (d.fallback_reason ? '. WARNING: ' + d.fallback_reason + '.' : '') + ((d.missing_serials || []).length ? ' WARNING: serial row(s) ' + d.missing_serials.join(', ') + ' still missing — check the photo and use Add item to add them manually.' : ' Check quantities/variants before saving.'))
      loadAll()
    } catch (e) { setReviewBanner('Image reading failed — check photo. ' + (e.message || e) + ' Use View photo and type items manually, or try Re-read photo again.') }
    finally { setRereading(null) }
  }
  async function saveOrder() {
    setReviewError('')
    if (!lines.length) { setReviewError('No items to save — use Add item to add a row first.'); return }
    if (lines.some(l => !String(l.item || '').trim())) { setReviewError('One row has no item name — fill it or Remove that row.'); return }
    setSaving(true)
    try {
      const r = await fetchWithTimeout(fetch, API + '/api/orders', { method: 'POST', headers: headers(), body: JSON.stringify({ customer: review.code, text: review.text, lines, inbox_id: review.inboxId }) }, 20000)
      const t = await r.text()
      if (!r.ok) { setReviewError('Save failed (HTTP ' + r.status + '): ' + t.slice(0, 200)); return }
      setToast('Order saved: ' + t.slice(0, 120)); loadAll(); setTab('orders')
    } catch (e) { setReviewError('Save failed (' + (e.message || e) + '). Check internet and try again.') }
    finally { setSaving(false) }
  }
  function updateLine(i, patch) { setLines(prev => prev.map((l, j) => j === i ? { ...l, ...patch } : l)) }
  function addBlankRow() {
    setReviewError('')
    setLines(prev => [...prev, { customer_text: '', item: '', subcategory: '', qty: '', unit: 'nos', rate: '', previous_rate: null, status: 'Needs confirmation', question: 'Manually added — fill item, qty, unit, then Confirm' }])
    setToast('Blank row added at the bottom — fill item name, qty and unit')
  }
  // In-page forms replace prompt()/confirm(): native dialogs were silently
  // suppressed in Deepika's tab, making Add to catalogue / Edit company look dead.
  function openCatalogueForm(i) {
    const l = lines[i]
    const guess = String(l.customer_text || '').replace(/^\d{1,3}[.)]\s*/, '').replace(/\d+(\.\d+)?\s*(case|box|pkt|nos|kg|litre|ltr|spray|bundle|bottle|can|roll|ream)\b/gi, '').replace(/\s+/g, ' ').trim()
    setCatalogueForm({ row: i, name: guess, category: 'Office Stationery', unit: l.unit || 'nos', aliases: String(l.customer_text || ''), source: String(l.customer_text || ''), rate: (l.rate ?? l.previous_rate ?? ''), error: '', saving: false })
  }
  async function submitCatalogueForm() {
    const f = catalogueForm; if (!f) return
    if (!f.name.trim()) { setCatalogueForm({ ...f, error: 'Enter the catalogue item name.' }); return }
    if (f.rate !== '' && f.rate != null && !(Number(f.rate) >= 0)) { setCatalogueForm({ ...f, error: 'Billing rate must be a number (or leave it blank).' }); return }
    setCatalogueForm({ ...f, saving: true, error: '' })
    try {
      const r = await fetchWithTimeout(fetch, API + '/api/items', { method: 'POST', headers: headers(), body: JSON.stringify({ name: f.name.trim(), category: f.category, subcategory: '', unit: f.unit || 'nos', aliases: f.aliases }) }, 20000)
      if (!r.ok) { setCatalogueForm({ ...f, saving: false, error: 'Could not add (HTTP ' + r.status + '): ' + (await r.text()).slice(0, 160) }); return }
      updateLine(f.row, { item: f.name.trim(), unit: f.unit || lines[f.row].unit, ...(f.rate !== '' && f.rate != null ? { rate: Number(f.rate) } : {}), question: 'Added to catalogue — confirm qty/variant', status: 'Needs confirmation' })
      setCatalogueForm(null); setToast('Added to catalogue: ' + f.name.trim()); loadCatalogue(true)
    } catch (e) { setCatalogueForm({ ...f, saving: false, error: 'Could not add (' + (e.message || e) + '). Check internet and try again.' }) }
  }
  function openCompanyForm() {
    const label = labels[review.code] || ''
    setCompanyForm({ name: label.split(' — ')[0] || '', branch: label.split(' — ')[1] || '', error: '', saving: false })
  }
  async function submitCompanyForm() {
    const f = companyForm; if (!f) return
    if (!f.name.trim()) { setCompanyForm({ ...f, error: 'Enter the company / exact Tally ledger name.' }); return }
    setCompanyForm({ ...f, saving: true, error: '' })
    try {
      const r = await fetchWithTimeout(fetch, API + '/api/customers', { method: 'PATCH', headers: headers(), body: JSON.stringify({ code: review.code, label: f.name.trim(), branch: f.branch.trim() }) }, 20000)
      if (!r.ok) { setCompanyForm({ ...f, saving: false, error: 'Could not save (HTTP ' + r.status + '): ' + (await r.text()).slice(0, 160) }); return }
      setCompanyForm(null); setToast('Company saved: ' + f.name.trim()); loadAll()
    } catch (e) { setCompanyForm({ ...f, saving: false, error: 'Could not save (' + (e.message || e) + '). Check internet and try again.' }) }
  }
  async function setStatus(id, field, value) {
    await fetch(API + '/api/orders/' + id, { method: 'PATCH', headers: headers(), body: JSON.stringify({ [field]: value }) }); loadAll()
  }
  // Messages inbox: WhatsApp-like two-pane chat inside Order Desk.
  async function loadChats(silent = false) {
    if (!silent && chats === null) setChatsError('')
    try {
      const r = await fetchWithTimeout(fetch, API + '/api/chats', { headers: headers() }, 20000)
      if (!r.ok) { if (!silent) { setChats([]); setChatsError('Chats could not load (HTTP ' + r.status + ') — Retry.') } return }
      const d = await r.json(); setChats(Array.isArray(d.chats) ? d.chats : []); setChatsError('')
    } catch (e) { if (!silent) { setChats([]); setChatsError('Chats could not load (' + (e.message || e) + '). Check internet, then Retry.') } }
  }
  async function openChat(code) {
    setActiveChat(code); setThreadLoading(true); setThreadError(''); setReplyText('')
    try {
      const r = await fetchWithTimeout(fetch, API + '/api/chats/' + encodeURIComponent(code) + '/messages', { headers: headers() }, 20000)
      if (!r.ok) { setThread(null); setThreadError('Chat could not load (HTTP ' + r.status + ') — tap the chat again to retry.'); return }
      setThread(await r.json())
      fetch(API + '/api/chats/' + encodeURIComponent(code) + '/read', { method: 'POST', headers: headers() }).then(() => loadChats(true)).catch(() => {})
    } catch (e) { setThread(null); setThreadError('Chat could not load (' + (e.message || e) + '). Check internet and tap the chat again.') }
    finally { setThreadLoading(false) }
  }
  useEffect(() => { if (tab === 'messages') { loadChats(); const t = setInterval(() => { if (!document.hidden) { loadChats(true); if (activeChat) openChatSilent(activeChat) } }, 20000); return () => clearInterval(t) } }, [tab])
  async function openChatSilent(code) {
    try { const r = await fetchWithTimeout(fetch, API + '/api/chats/' + encodeURIComponent(code) + '/messages', { headers: headers() }, 20000); if (r.ok) setThread(await r.json()) } catch {}
  }
  useEffect(() => { const el = chatBodyRef.current; if (el) requestAnimationFrame(() => { el.scrollTop = el.scrollHeight }) }, [thread && thread.messages && thread.messages.length, activeChat, threadLoading])
  // Photo thumbnails in bubbles (cached blob URLs; click opens full modal)
  useEffect(() => { if (!thread || !thread.messages) return; let live = true
    thread.messages.filter(m => m.kind === 'image' && m.has_media && m.inbox_id && !photoThumbs[m.inbox_id]).slice(-12).forEach(async m => {
      try { const r = await fetchWithTimeout(fetch, API + '/api/media/' + m.inbox_id, { headers: headers() }, 20000); if (!r.ok) return; const blob = await r.blob(); if (live && blob.size) setPhotoThumbs(v => v[m.inbox_id] ? v : { ...v, [m.inbox_id]: URL.createObjectURL(blob) }) } catch {}
    }); return () => { live = false } }, [thread && thread.messages && thread.messages.length, activeChat])
  async function sendChatReply() {
    const text = replyText.trim(); if (!text || !activeChat || replySending) return
    setReplySending(true); setThreadError('')
    try {
      const r = await fetchWithTimeout(fetch, API + '/api/chats/' + encodeURIComponent(activeChat) + '/reply', { method: 'POST', headers: headers(), body: JSON.stringify({ text }) }, 20000)
      const d = await r.json().catch(() => ({}))
      if (d.message) setThread(prev => prev ? { ...prev, messages: [...prev.messages, d.message] } : prev)
      if (!r.ok) { setThreadError(d.template_required ? '24-hour window closed — customer must message first, or send an approved template from Order Review.' : 'Send failed: ' + (d.detail || d.error || ('HTTP ' + r.status))); return }
      setReplyText(''); loadChats(true)
    } catch (e) { setThreadError('Send failed (' + (e.message || e) + '). Check internet and try again.') }
    finally { setReplySending(false) }
  }
  async function playVoice(id) {
    try { const r = await fetchWithTimeout(fetch, API + '/api/media/' + id, { headers: headers() }, 30000); if (!r.ok) throw new Error('HTTP ' + r.status); const blob = await r.blob(); setVoiceUrls(v => ({ ...v, [id]: URL.createObjectURL(blob) })) }
    catch (e) { setThreadError('Voice note could not load (' + (e.message || e) + ') — media may have expired.') }
  }
  async function transcribeVoice(id) {
    setTranscripts(v => ({ ...v, [id]: 'Transcribing…' }))
    try { const r = await fetchWithTimeout(fetch, API + '/api/transcribe', { method: 'POST', headers: headers(), body: JSON.stringify({ inbox_id: id }) }, 60000); const d = await r.json().catch(() => ({})); setTranscripts(v => ({ ...v, [id]: d.text || ('Transcription failed: ' + (d.error || r.status)) })) }
    catch (e) { setTranscripts(v => ({ ...v, [id]: 'Transcription failed (' + (e.message || e) + ')' })) }
  }
  async function openDocument(id) {
    try { const r = await fetchWithTimeout(fetch, API + '/api/media/' + id, { headers: headers() }, 30000); if (!r.ok) throw new Error('HTTP ' + r.status); const blob = await r.blob(); window.open(URL.createObjectURL(blob), '_blank') }
    catch (e) { setThreadError('Document could not load (' + (e.message || e) + ') — media may have expired.') }
  }
  async function saveCompany(code) {
    const name = document.getElementById('co-' + code).value.trim()
    const branch = document.getElementById('br-' + code).value.trim()
    if (!name) return alert('Enter company name')
    await fetch(API + '/api/customers', { method: 'PATCH', headers: headers(), body: JSON.stringify({ code, label: name, branch }) }); loadAll()
  }

  if (loading) return (<div className="login"><div className="login-card" role="status" aria-live="polite"><h1>Sangam Order Desk</h1><div className="spinner" aria-hidden="true" /><p><strong>Loading your orders…</strong></p><p className="meta">This should take a few seconds. If it cannot load, you will see a Retry option — it will not stay here.</p><div className="skel" aria-hidden="true" /><div className="skel skel-short" aria-hidden="true" /></div></div>)
  if (!loggedIn) return (
    <div className="login"><form onSubmit={login}>
      <h1>Sangam Order Desk</h1><p>Login to see customer orders</p>
      <input type="password" placeholder="Password" value={key} onChange={e => setKey(e.target.value)} />
      <button disabled={loginBusy}>{loginBusy ? 'Logging in…' : 'Login'}</button>{toast && <p className="err">{toast}</p>}
    </form></div>
  )

  const byCustomer = {}
  inbox.filter(x => x.kind !== 'status' && x.id > (processedMax[x.customer_code] || 0)).forEach(x => { (byCustomer[x.customer_code] ||= []).push(x) })
  const newCount = inbox.filter(x => x.kind !== 'status' && x.id > lastSeen.current).length
  const inDate = o => { const d = new Date(o.created_at + 'Z'); const now = new Date(); const day = x => x.toDateString();
    if (dateFilter === 'Today') return day(d) === day(now);
    if (dateFilter === 'Yesterday') return day(d) === day(new Date(now - 864e5));
    if (dateFilter === 'Last week') return now - d < 7 * 864e5;
    if (dateFilter === 'Last month') return now - d < 30 * 864e5;
    if (dateFilter === 'Custom') return customDate && d.toISOString().slice(0,10) === customDate;
    return true }
  const filtered = orders.filter(o => inDate(o) && (filter === 'All' ? true : ['Unpaid','Paid'].includes(filter) ? (o.payment_status || 'Unpaid') === filter : (o.workflow_status || 'New') === filter))

  return (
    <div className="layout">
      <aside>
        <h1>Sangam Order Desk</h1><p>WhatsApp orders, made simple</p>
        {[['queue','New Orders'],['messages','Messages'],['orders','All Orders'],['review','Order Review'],['catalogue','Catalogue'],['status','Delivery Status'],['system','System']].map(([id, label]) =>
          <button key={id} className={tab === id ? 'active' : ''} onClick={() => { setTab(id); if (id === 'system') loadSystem() }}>{label}{id === 'queue' && newCount > 0 && <span className="badge">{newCount}</span>}{id === 'messages' && chats && chats.reduce((n,c)=>n+(c.unread||0),0) > 0 && <span className="badge">{chats.reduce((n,c)=>n+(c.unread||0),0)}</span>}</button>)}
        <button onClick={logout} className="logout">Logout</button>
      </aside>
      <main>
        {refreshing && hasLoaded && <div className="refresh-bar" role="status" aria-live="polite"><span className="spinner spinner-sm" aria-hidden="true" /> Refreshing…</div>}
        {loadError && <div className="card"><p className="err">{loadError}</p><button onClick={() => { setLoadError(''); loadAll(); loadCatalogue(true) }}>Retry loading</button></div>}
        {tab === 'queue' && <><h2>New Orders</h2>
          {!hasLoaded && <Skeleton label="Loading new orders…" />}
          {hasLoaded && Object.keys(byCustomer).length === 0 && <p>No customer messages yet.</p>}{Object.entries(byCustomer).map(([code, rows]) => (
            <div className="card" key={code}>
              <b>{labels[code] || code}</b> <span className="meta">{code} · ending {rows[0].sender_last4}</span>
              {openOrder(code) && <span className="pill">Open order #{openOrder(code).id} · {openOrder(code).workflow_status}</span>}
              {!labels[code] && <div className="clarify"><b>New customer — clarify first</b>
                <input id={'co-' + code} placeholder="Company name" /><input id={'br-' + code} placeholder="Branch" />
                <button onClick={() => saveCompany(code)}>Save company</button></div>}
              <p>{rows.slice(0, 4).map(x => String(x.body||'').replace(/\[(?:image|document)[^\]]*(?:human check|image reading failed)[^\]]*\]/gi,'Photo order — check photo / Re-read photo').split('\n').filter(l => !/^(company name|branch|name)\s*:/i.test(l.trim())).join('\n')).join('\n').split('\n').filter((l,i,a) => { const n = s => s.toLowerCase().replace(/s\b/g,'').replace(/\s+/g,' ').trim(); return a.findIndex(x => n(x) === n(l)) === i }).join('\n')}</p>
              <p className="meta">{new Date(rows[0].created_at + 'Z').toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}</p>
              {rows.filter(x => x.kind === 'image' || x.kind === 'document').map(x =>
                <span key={x.id}><button onClick={() => viewPhoto(x.id)}>View photo</button><button disabled={rereading===x.id} onClick={() => rereadPhoto(code, x.id, '')}>{rereading===x.id ? 'Reading photo…' : 'Re-read photo'}</button></span>)}
              {rows.filter(x => x.kind === 'audio').map(x =>
                <button key={x.id} onClick={async () => { const r = await fetch(API + '/api/transcribe', { method: 'POST', headers: headers(), body: JSON.stringify({ inbox_id: x.id }) }); const d = await r.json(); if (d.text) { const pr = await fetch(API + '/api/parse', { method: 'POST', headers: headers(), body: JSON.stringify({ customer: code, text: d.text }) }); setLines(await pr.json()); setReview({ code, text: d.text, inboxId: x.id }); setTab('review') } else alert('Transcription failed') }}>Transcribe voice</button>)}
              <button onClick={() => openCustomer(code, rows)}>{busy===code?'Opening…':'Open order'}</button>
            </div>))}
        </>}
        {tab === 'messages' && <><h2>Messages</h2>
          {chatsError && <div className="card"><p className="err">{chatsError}</p><button onClick={() => loadChats()}>Retry loading chats</button></div>}
          <div className={'chat-layout' + (activeChat ? ' chat-open' : '')}>
            <div className="chat-list">
              <div className="chat-search-wrap"><input className="chat-search" placeholder="Search company, branch, code…" value={chatSearch} onChange={e => setChatSearch(e.target.value)} /></div>
              <div className="chat-rows">
              {chats === null && <Skeleton label="Loading chats…" rows={5} />}
              {chats !== null && chats.length === 0 && !chatsError && <p className="meta" style={{padding:12}}>No customer chats yet. When a customer messages the Sangam WhatsApp number, their chat appears here.</p>}
              {(chats || []).filter(c => (c.label + ' ' + c.branch + ' ' + c.code + ' ' + c.last_body).toLowerCase().includes(chatSearch.toLowerCase())).map(c => {
                const name = c.label || c.code; const initials = name.replace(/[^A-Za-z ]/g,'').split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0].toUpperCase()).join('') || '?'
                const when = c.last_at ? new Date(c.last_at + 'Z') : null
                const today = when && when.toDateString() === new Date().toDateString()
                return <button type="button" key={c.code} className={'chat-row' + (activeChat === c.code ? ' active' : '')} onClick={() => openChat(c.code)}>
                  <span className="chat-avatar" aria-hidden="true">{initials}</span>
                  <span className="chat-row-main">
                    <span className="chat-row-top"><b>{name}</b><span className="meta">{when ? (today ? when.toLocaleTimeString('en-IN',{timeZone:'Asia/Kolkata',hour:'numeric',minute:'2-digit'}) : when.toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata',day:'2-digit',month:'short'})) : ''}</span></span>
                    <span className="chat-preview">{c.last_direction === 'out' ? '✓ ' : ''}{c.last_body}</span>
                    <span className="meta">{c.code}{c.branch ? ' · ' + c.branch : ''}{c.sender_last4 ? ' · ending ' + c.sender_last4 : ''}</span>
                  </span>
                  {c.unread > 0 && <span className="badge">{c.unread}</span>}
                </button> })}
              </div>
            </div>
            <div className="chat-thread">
              {!activeChat && <div className="chat-empty"><p><b>Select a chat</b></p><p className="meta">Full WhatsApp conversation with that customer — text, photos, voice notes and our replies.</p></div>}
              {activeChat && <>
                <div className="chat-head">
                  <button type="button" className="chat-back" onClick={() => { setActiveChat(''); setThread(null) }}>← Chats</button>
                  <span className="chat-avatar" aria-hidden="true">{(((thread && thread.customer && (thread.customer.label || thread.customer.code)) || activeChat || '?').replace(/[^A-Za-z ]/g,'').split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0].toUpperCase()).join('')) || '?'}</span>
                  <span className="chat-head-main"><b>{thread && thread.customer ? (thread.customer.label || thread.customer.code) : activeChat}</b>
                  <span className="meta">{thread && thread.customer ? [thread.customer.branch, thread.customer.code, thread.customer.sender_last4 && 'ending ' + thread.customer.sender_last4].filter(Boolean).join(' · ') : ''}</span></span>
                  <button type="button" onClick={() => openChat(activeChat)}>Refresh</button>
                </div>
                <div className="chat-body" ref={chatBodyRef}>
                  {threadLoading && !thread && <Skeleton label="Loading conversation…" rows={5} />}
                  {threadError && <p className="err">{threadError}</p>}
                  {thread && thread.messages.length === 0 && <p className="meta">No messages in this chat yet.</p>}
                  {thread && thread.messages.map((m, i) => {
                    const d = new Date(m.created_at + 'Z')
                    const dayLabel = d.toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })
                    const prev = thread.messages[i-1]; const prevDay = prev ? new Date(prev.created_at + 'Z').toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' }) : ''
                    const ticks = m.direction === 'out' ? ({ sent: '✓ sent', delivered: '✓✓ delivered', read: '✓✓ read', failed: '⚠ failed' }[m.delivery_status] || m.delivery_status || '') : ''
                    return <React.Fragment key={m.id}>
                      {dayLabel !== prevDay && <div className="chat-date">{dayLabel}</div>}
                      <div className={'bubble ' + (m.direction === 'out' ? 'bubble-out' : 'bubble-in')}>
                        {m.kind === 'image' && <><div>📷 Photo{m.caption ? ' — ' + m.caption : ''}</div>
                          {photoThumbs[m.inbox_id] && <button type="button" className="chat-thumb" onClick={() => setPhoto({ url: photoThumbs[m.inbox_id], shared: true })} aria-label="View photo full size"><img src={photoThumbs[m.inbox_id]} alt="Customer photo" /></button>}
                          {m.has_media && !photoThumbs[m.inbox_id] && <button type="button" onClick={() => viewPhoto(m.inbox_id)}>View photo</button>}
                          {/^\[image order\]/.test(m.body || '') && <details><summary>Photo reading (order text)</summary><div>{m.body.replace(/^\[image order\]\s*/,'')}</div></details>}</>}
                        {(m.kind === 'audio' || m.kind === 'voice') && <><div>🎤 Voice note</div>
                          {voiceUrls[m.inbox_id] ? <audio controls src={voiceUrls[m.inbox_id]} /> : <button type="button" onClick={() => playVoice(m.inbox_id)}>▶ Play</button>}
                          <button type="button" onClick={() => transcribeVoice(m.inbox_id)}>Transcribe</button>
                          {transcripts[m.inbox_id] && <div className="meta">{transcripts[m.inbox_id]}</div>}</>}
                        {m.kind === 'document' && <><div>📄 {m.filename || 'Document'}{m.caption ? ' — ' + m.caption : ''}</div>
                          {m.has_media && <button type="button" onClick={() => openDocument(m.inbox_id)}>Open document</button>}
                          {/^\[image order\]/.test(m.body || '') && <details><summary>Document reading (order text)</summary><div>{m.body.replace(/^\[image order\]\s*/,'')}</div></details>}</>}
                        {m.kind === 'video' && <div>🎥 Video{m.caption ? ' — ' + m.caption : ''}</div>}
                        {!['image','audio','voice','document','video'].includes(m.kind) && <div>{String(m.body || '').replace(/\[(?:image|document|audio|voice|video|message)[^\]]*\]\s*/gi,'') || m.body}</div>}
                        <div className="bubble-meta">{d.toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit' })}{ticks ? ' · ' + ticks : ''}{m.source === 'auto' ? ' · auto-reply' : ''}</div>
                      </div>
                    </React.Fragment> })}
                  <div ref={threadEndRef} />
                </div>
                {thread && !thread.window_open && <p className="chat-window-warn">⚠ 24-hour window closed — free-form reply will be rejected by WhatsApp. Customer must message first, or send an approved template from Order Review.</p>}
                <div className="chat-reply">
                  <textarea rows={2} placeholder={thread && !thread.window_open ? 'Window closed — template needed' : 'Type a reply… (Enter to send)'} value={replyText}
                    onChange={e => setReplyText(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendChatReply() } }} />
                  <button type="button" disabled={replySending || !replyText.trim()} onClick={sendChatReply}>{replySending ? 'Sending…' : 'Send'}</button>
                </div>
              </>}
            </div>
          </div>
        </>}
        {tab === 'orders' && <><h2>All Orders</h2>
          <div className="card"><label>Date <select value={dateFilter} onChange={e => setDateFilter(e.target.value)}>{['All','Today','Yesterday','Last week','Last month','Custom'].map(f => <option key={f}>{f}</option>)}</select></label>
          {dateFilter === 'Custom' && <input type="date" value={customDate} onChange={e => setCustomDate(e.target.value)} />}
          <label>Status <select value={filter} onChange={e => setFilter(e.target.value)}>{['All', ...STATUSES, 'Unpaid', 'Paid'].map(f => <option key={f}>{f}</option>)}</select></label></div>
          {!hasLoaded ? <Skeleton label="Loading orders…" /> : <><p className="meta">{filtered.length} orders</p>{filtered.length === 0 && <p>No orders match these filters. Change Date/Status above.</p>}</>}{filtered.map(o => { const ls = JSON.parse(o.lines_json || '[]'); return (
            <div className="card" key={o.id} onClick={() => { setLines(ls); setReview({ code: o.customer_code, text: o.raw_text || '', inboxId: o.last_inbox_id }); setTab('review') }}>
              <b>Order #{o.id}</b> · {labels[o.customer_code] || o.customer_code} <span className="meta">{new Date(o.created_at + 'Z').toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} · {ls.length} items · Rs {ls.reduce((s,l) => s + (parseFloat(l.qty)||0)*(parseFloat(l.rate)||0), 0).toFixed(2)}</span> <button>Open order</button>
              <p>{ls.map(l => `${l.item}${l.subcategory ? ' (' + l.subcategory + ')' : ''} x ${l.qty ?? '?'} ${l.unit}`).join(', ')}</p>
              <label>Status <select value={o.workflow_status || 'New'} onClick={e => e.stopPropagation()} onChange={e => setStatus(o.id, 'workflow_status', e.target.value)}>
                {STATUSES.map(s => <option key={s}>{s}</option>)}</select></label>
              <label>Payment <select value={o.payment_status || 'Unpaid'} onClick={e => e.stopPropagation()} onChange={e => setStatus(o.id, 'payment_status', e.target.value)}>
                {['Unpaid','Part paid','Paid'].map(s => <option key={s}>{s}</option>)}</select></label>
            </div>) })}
        </>}
        {tab === 'review' && <><h2>Order Review</h2>
          {!review ? <p>Open a customer from New Orders.</p> : <div className="card">
            <b>Company: {(labels[review.code] || review.code).split(' — ')[0]}</b>{' '}
            <button type="button" onClick={openCompanyForm}>Edit company / Tally name</button>
            {(labels[review.code]||'').includes(' — ') && <span> · Branch: {(labels[review.code]).split(' — ')[1]}</span>}<span className="meta"> · {review.code}</span>
            <p className="meta">{review.open ? `Open order #${review.open.id} (${review.open.workflow_status}) — new items will be added to it.` : 'No open order — this will be a new order.'}</p>
            {reviewBanner && <p className={/failed|WARNING/i.test(reviewBanner) ? 'err' : 'meta'}>{reviewBanner}</p>}
            {reviewError && <p className="err">{reviewError}</p>}
            {review.imageFailed && <p className="err">Photo not converted yet — click Re-read photo. If reading fails, check the photo and use Add item to type items manually. Do not confirm from the rows below alone.</p>}
            {(review.photoIds || []).map(id => <span key={id}><button type="button" onClick={() => viewPhoto(id)}>View photo</button><button type="button" disabled={rereading===id} onClick={() => rereadPhoto(review.code, id, '')}>{rereading===id ? 'Reading photo…' : 'Re-read photo'}</button></span>)}
            <button type="button" onClick={addBlankRow}>+ Add item</button>
            {items.length > 0 && <CatalogueDatalist items={items} />}{catalogueLoading && items.length === 0 && <p className="meta"><span className="spinner spinner-sm" aria-hidden="true" /> Loading catalogue for item suggestions… you can still type items manually.</p>}
            <table><thead><tr><th>Item</th><th>Qty</th><th>Unit</th><th>Previous rate</th><th>Billing rate</th><th></th><th>Status</th></tr></thead>
            <tbody>{lines.map((l, i) => <tr key={i} className={String(l.status||'').includes('Needs') ? 'warn' : ''}>
              <td><input list="catalogueNames" placeholder="Item name" value={l.item || ''} onChange={e => updateLine(i, { item: e.target.value })} style={{width:200}} /><br />
                <span className="meta">{l.customer_text}{l.pack_info ? ' · '+l.pack_info : ''}</span>
                {l.item === 'Unmatched item' && <><br /><button type="button" onClick={() => openCatalogueForm(i)}>Add to catalogue</button></>}</td>
              <td><input inputMode="decimal" value={l.qty ?? ''} onChange={e => updateLine(i, { qty: e.target.value === '' ? '' : parseFloat(e.target.value) })} /></td>
              <td><input value={l.unit || ''} onChange={e => updateLine(i, { unit: e.target.value })} style={{width:64}} /></td><td>{l.previous_rate ?? '—'}</td>
              <td><input inputMode="decimal" value={l.rate ?? ''} onChange={e => updateLine(i, { rate: e.target.value === '' ? '' : parseFloat(e.target.value) })} />
                {l.previous_rate != null && l.rate !== '' && l.rate != null && Number(l.rate) !== Number(l.previous_rate) && <label className="meta"><input type="checkbox" checked={!!l.store_default} onChange={e => updateLine(i, { store_default: e.target.checked })} style={{width:'auto'}} /> Store as this customer's default rate</label>}</td>
              <td><button type="button" onClick={() => setLines(lines.filter((_, j) => j !== i))}>Remove</button></td>
              <td>{l.status}{l.brand_source==='remembered' && <><br /><span className="meta">Brand remembered from previous order</span></>}<br /><span className="meta">{l.question}</span>{String(l.status||'').includes('Needs') && <><br /><button type="button" onClick={() => updateLine(i, { status: 'Confirmed', question: '' })}>Confirm</button></>}</td></tr>)}</tbody></table>
            {busy && lines.length === 0 ? <Skeleton label="Reading order…" rows={4} /> : lines.length === 0 && <p className="meta">No rows yet — click + Add item to add one manually.</p>}
            <button type="button" onClick={addBlankRow}>+ Add item</button>
            {(() => { const sub = lines.reduce((s,l) => s + (parseFloat(l.qty)||0)*(parseFloat(l.rate)||0), 0); return <p><b>Subtotal Rs {sub.toFixed(2)} · GST 18% Rs {(sub*0.18).toFixed(2)} · Grand total Rs {(sub*1.18).toFixed(2)}</b></p> })()}
            {lines.some(l=>String(l.status||'').includes('Needs')) && <button type="button" onClick={() => setLines(lines.map(l=>({...l,status:'Confirmed',question:''})))}>Mark all confirmed</button>}
            <button type="button" disabled={saving} onClick={saveOrder}>{saving ? 'Saving…' : 'Save order'}</button>
            <button type="button" onClick={() => { try { const sub = lines.reduce((s,l) => s + (parseFloat(l.qty)||0)*(parseFloat(l.rate)||0), 0); const tax = sub * 0.18; const esc = v => String(v||'').replace(/&/g,'&amp;').replace(/</g,'&lt;'); const itemsXml = lines.map(l => '<ALLINVENTORYENTRIES.LIST><STOCKITEMNAME>' + esc(l.item) + '</STOCKITEMNAME><RATE>' + (l.rate||0) + '/' + (l.unit||'nos') + '</RATE><AMOUNT>' + ((parseFloat(l.qty)||0)*(parseFloat(l.rate)||0)).toFixed(2) + '</AMOUNT><ACTUALQTY>' + (l.qty||0) + ' ' + (l.unit||'nos') + '</ACTUALQTY><BILLEDQTY>' + (l.qty||0) + ' ' + (l.unit||'nos') + '</BILLEDQTY></ALLINVENTORYENTRIES.LIST>').join(''); const xml = '<?xml version="1.0" encoding="UTF-8"?><ENVELOPE><HEADER><TALLYREQUEST>Import Data</TALLYREQUEST></HEADER><BODY><IMPORTDATA><REQUESTDESC><REPORTNAME>Vouchers</REPORTNAME></REQUESTDESC><REQUESTDATA><TALLYMESSAGE><VOUCHER VCHTYPE="Sales" ACTION="Create"><DATE>' + new Date().toISOString().slice(0,10).replace(/-/g,'') + '</DATE><VOUCHERTYPENAME>Sales</VOUCHERTYPENAME><PARTYLEDGERNAME>' + esc(labels[review.code] || review.code) + '</PARTYLEDGERNAME><ISINVOICE>Yes</ISINVOICE>' + itemsXml + '<LEDGERENTRIES.LIST><LEDGERNAME>' + esc(labels[review.code] || review.code) + '</LEDGERNAME><ISDEEMEDPOSITIVE>Yes</ISDEEMEDPOSITIVE><AMOUNT>-' + (sub+tax).toFixed(2) + '</AMOUNT></LEDGERENTRIES.LIST><LEDGERENTRIES.LIST><LEDGERNAME>Sales</LEDGERNAME><ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE><AMOUNT>' + sub.toFixed(2) + '</AMOUNT></LEDGERENTRIES.LIST><LEDGERENTRIES.LIST><LEDGERNAME>CGST</LEDGERNAME><ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE><AMOUNT>' + (tax/2).toFixed(2) + '</AMOUNT></LEDGERENTRIES.LIST><LEDGERENTRIES.LIST><LEDGERNAME>SGST</LEDGERNAME><ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE><AMOUNT>' + (tax/2).toFixed(2) + '</AMOUNT></LEDGERENTRIES.LIST></VOUCHER></TALLYMESSAGE></REQUESTDATA></IMPORTDATA></BODY></ENVELOPE>'; const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([xml], { type: 'text/xml' })); a.download = 'sangam-tally.xml'; a.click(); setToast('Tally XML downloaded') } catch (e) { setReviewError('Tally XML failed: ' + (e.message || e)) } }}>Download Tally XML</button>
            <button type="button" onClick={() => setWaConfirm(true)}>Send confirmation on WhatsApp</button>
            {waConfirm && <div className="clarify"><b>Send this WhatsApp message?</b>
              <p>{'Namaste, Sangam Marketing Services received your order:\n' + lines.map(l => '- ' + l.item + (l.subcategory ? ' (' + l.subcategory + ')' : '') + ' x ' + (l.qty ?? '?') + ' ' + l.unit).join('\n') + '\nPlease confirm this is correct.'}</p>
              <button type="button" onClick={async () => { setWaConfirm(false); setReviewError(''); try { const summary = 'Namaste, Sangam Marketing Services received your order:\n' + lines.map(l => '- ' + l.item + (l.subcategory ? ' (' + l.subcategory + ')' : '') + ' x ' + (l.qty ?? '?') + ' ' + l.unit).join('\n') + '\nPlease confirm this is correct.'; const r = await fetchWithTimeout(fetch, API + '/api/reply', { method: 'POST', headers: headers(), body: JSON.stringify({ inbox_id: review.inboxId, text: summary }) }, 20000); const t = await r.text(); if (!r.ok) setReviewError('WhatsApp send failed (HTTP ' + r.status + '): ' + t.slice(0,200)); else setToast('WhatsApp confirmation sent') } catch (e) { setReviewError('WhatsApp send failed (' + (e.message || e) + ')') } }}>Yes, send</button>
              <button type="button" onClick={() => setWaConfirm(false)}>Cancel</button></div>}
          </div>}
        </>}
        {tab === 'catalogue' && <><h2>Catalogue ({items.length} items)</h2><button disabled={catalogueLoading} onClick={() => loadCatalogue(true)}>{catalogueLoading ? 'Loading catalogue…' : 'Refresh catalogue'}</button>
          {catalogueError && <div className="card"><p className="err">{catalogueError}</p><button onClick={() => loadCatalogue(true)}>Retry loading catalogue</button></div>}
          {catalogueLoading && items.length === 0 && <Skeleton label="Loading catalogue (688 items)…" rows={5} />}<div className="card"><b>Chettiar — Our Brand ({items.filter(x=>x.category.includes('Chettiar')).length})</b>{items.filter(x=>x.category.includes('Chettiar')).map((x,i)=><div key={i}>{x.name} · {x.subcategory} · {x.unit}</div>)}</div>
          <input placeholder="Search items" value={search} onChange={e => { setSearch(e.target.value); setCatLimit(100) }} />
          <div className="card"><b>Add new item</b><br />
            <input id="newItemName" placeholder="Item name" /><input id="newItemCat" placeholder="Category" /><input id="newItemSub" placeholder="Subcategory" /><input id="newItemUnit" placeholder="Unit (nos/pkt/box)" />
            <button onClick={async () => { const name = document.getElementById('newItemName').value.trim(); if (!name) return alert('Enter item name'); const r = await fetch(API + '/api/items', { method: 'POST', headers: headers(), body: JSON.stringify({ name, category: document.getElementById('newItemCat').value, subcategory: document.getElementById('newItemSub').value, unit: document.getElementById('newItemUnit').value || 'nos', aliases: name }) }); alert(r.ok ? 'Added: ' + name : 'Could not add'); if (r.ok) loadCatalogue(true) }}>Add item</button></div>
          {(() => { const matches = items.filter(x => (x.name + x.category + (x.subcategory||'')).toLowerCase().includes(search.toLowerCase())); return <>
            {items.length > 0 && <p className="meta">Showing {Math.min(catLimit, matches.length)} of {matches.length} matching items{search ? ' for “' + search + '”' : ''}.</p>}
            {matches.slice(0, catLimit).map((x, i) =>
              <div className="card" key={i}><b>{x.name}</b> <span className="meta">{x.category} / {x.subcategory} · {x.unit}</span></div>)}
            {matches.length > catLimit && <button onClick={() => setCatLimit(catLimit + 100)}>Show more items ({matches.length - catLimit} remaining)</button>}
          </> })()}</>}
        {tab === 'system' && <><h2>System</h2>
          <div className="card"><button disabled={systemLoading} onClick={loadSystem}>{systemLoading ? 'Loading status…' : 'Refresh status'}</button> <button onClick={downloadBackup}>Download backup</button>
          {systemError && <p className="err">{systemError}</p>}
          {!system ? (systemLoading || !systemError ? <Skeleton label="Loading system status…" /> : <p className="meta">No system status yet — Refresh status to retry.</p>) : <>
            <p><b>Version:</b> {system.version} · <b>Session:</b> {system.config.session_hours} hours · <b>AI:</b> {system.config.ai_configured ? 'on' : 'off'} · <b>WhatsApp sending:</b> {system.config.whatsapp_sending_configured ? 'configured' : 'not configured'} · <b>Webhook signature:</b> {system.config.webhook_signature_configured ? 'verified' : 'NOT configured — add META_APP_SECRET'}</p>
            <p><b>Messages:</b> {system.counts.inbox_messages} · <b>Orders:</b> {system.counts.orders} · <b>Catalogue:</b> {system.counts.catalogue_items} · <b>Failed deliveries:</b> {system.counts.failed_deliveries} · <b>Errors (24h):</b> {system.counts.system_errors_24h}</p>
            <p className="meta">Last message (UTC): {system.last_inbox_at || '—'}</p>
            <h3>Recent problems</h3>{system.recent_system_events.length === 0 ? <p className="meta">None recorded.</p> : system.recent_system_events.map((x,i) => <p key={i}><b>{x.level}</b> {x.kind} — {x.message} <span className="meta">{x.created_at} UTC</span></p>)}
            <h3>Recent changes (audit)</h3>{system.recent_audit.length === 0 ? <p className="meta">None recorded yet.</p> : system.recent_audit.map((x,i) => <p key={i}>{x.action} · {x.entity} {x.entity_id} {x.customer_code} — {x.details} <span className="meta">{x.created_at} UTC</span></p>)}
          </>}</div></>}
        {tab === 'status' && <><h2>Delivery Status</h2>
          {!hasLoaded && <Skeleton label="Loading delivery status…" />}
          {hasLoaded && inbox.filter(x => x.kind === 'status').length === 0 && <p>No delivery updates yet.</p>}
          {Object.values(inbox.filter(x => x.kind === 'status').reduce((m,x) => { if (!m[x.customer_code]) m[x.customer_code] = x; return m }, {})).map(x => <div className="card" key={x.id}><b>{x.body.replace('[delivery ','').replace(']','')}</b> <span className="meta">{labels[x.customer_code] || x.customer_code} · {new Date(x.created_at + 'Z').toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}</span></div>)}</>}
      </main>
      {catalogueForm && <Modal title="Add to catalogue" subtitle={'Customer wrote: ' + (catalogueForm.source || catalogueForm.aliases || '—')} busy={catalogueForm.saving} onClose={() => setCatalogueForm(null)}>
        <form onSubmit={e => { e.preventDefault(); submitCatalogueForm() }}>
          <label className="modal-field">Item name *
            <input placeholder="Catalogue item name" value={catalogueForm.name} onChange={e => setCatalogueForm({ ...catalogueForm, name: e.target.value })} /></label>
          <label className="modal-field">Category
            <input list="catalogueCategories" placeholder="Category" value={catalogueForm.category} onChange={e => setCatalogueForm({ ...catalogueForm, category: e.target.value })} /></label>
          <datalist id="catalogueCategories">{[...new Set(items.map(x => x.category).filter(Boolean))].map(c => <option key={c} value={c} />)}</datalist>
          <label className="modal-field">Unit
            <input list="catalogueUnits" placeholder="Unit (nos/pkt/box/case/kg)" value={catalogueForm.unit} onChange={e => setCatalogueForm({ ...catalogueForm, unit: e.target.value })} /></label>
          <datalist id="catalogueUnits">{['nos','pkt','box','case','kg','litre','bundle','bottle','can','roll','ream'].map(u => <option key={u} value={u} />)}</datalist>
          <label className="modal-field">Customer words / aliases (comma separated)
            <input placeholder="How customers write this item" value={catalogueForm.aliases} onChange={e => setCatalogueForm({ ...catalogueForm, aliases: e.target.value })} /></label>
          <label className="modal-field">Billing rate for this order (₹, optional)
            <input inputMode="decimal" placeholder="e.g. 120" value={catalogueForm.rate ?? ''} onChange={e => setCatalogueForm({ ...catalogueForm, rate: e.target.value })} /></label>
          {catalogueForm.error && <p className="err" role="alert">{catalogueForm.error}</p>}
          <div className="modal-actions">
            <button type="button" className="btn-secondary" disabled={catalogueForm.saving} onClick={() => setCatalogueForm(null)}>Cancel</button>
            <button type="submit" disabled={catalogueForm.saving}>{catalogueForm.saving ? 'Adding…' : 'Add to catalogue'}</button>
          </div>
        </form>
      </Modal>}
      {companyForm && <Modal title="Edit company / Tally name" subtitle="Use the exact Tally ledger name for billing." busy={companyForm.saving} onClose={() => setCompanyForm(null)}>
        <form onSubmit={e => { e.preventDefault(); submitCompanyForm() }}>
          <label className="modal-field">Company name (exact Tally ledger name) *
            <input placeholder="Company name (exact Tally ledger name)" value={companyForm.name} onChange={e => setCompanyForm({ ...companyForm, name: e.target.value })} /></label>
          <label className="modal-field">Branch
            <input placeholder="Branch" value={companyForm.branch} onChange={e => setCompanyForm({ ...companyForm, branch: e.target.value })} /></label>
          {companyForm.error && <p className="err" role="alert">{companyForm.error}</p>}
          <div className="modal-actions">
            <button type="button" className="btn-secondary" disabled={companyForm.saving} onClick={() => setCompanyForm(null)}>Cancel</button>
            <button type="submit" disabled={companyForm.saving}>{companyForm.saving ? 'Saving…' : 'Save company'}</button>
          </div>
        </form>
      </Modal>}
      {photo && <div className="photo-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) { if (photo.url && !photo.shared) URL.revokeObjectURL(photo.url); setPhoto(null) } }}>
        <div className="photo-modal" role="dialog" aria-modal="true" aria-label="Customer photo">
          <div className="photo-modal-head"><b>Customer photo</b>{photo.url && <a href={photo.url} target="_blank" rel="noreferrer">Open full size</a>}
            <button type="button" onClick={() => { if (photo.url && !photo.shared) URL.revokeObjectURL(photo.url); setPhoto(null) }}>Close ✕</button></div>
          {photo.loading && <p>Loading photo…</p>}
          {photo.error && <p className="err">{photo.error}</p>}
          {photo.url && <img src={photo.url} alt="Customer order photo" />}
        </div>
      </div>}
      {toast && <div className="toast" onClick={() => setToast('')}>{toast} ✕</div>}
    </div>
  )
}
createRoot(document.getElementById('root')).render(<App />)
