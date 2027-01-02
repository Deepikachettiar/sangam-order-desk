# Sangam Order Desk — Complete Build Checklist

## 1. Foundation and catalogue

- [x] Sangam brochure and real bills reviewed
- [x] Catalogue structure: category → subcategory → item family → exact variant
- [x] 155 catalogue rows in review workbook
- [x] Customer spellings/aliases mapped
- [x] Add-new-item path designed
- [ ] Confirm pack conversions (case/box/bundle quantities)
- [ ] Confirm current own-brand range
- [ ] Confirm whether Design & Print services are still offered
- [x] Load final catalogue into live dashboard database (155 items verified live)

## 2. WhatsApp connection

- [x] Direct Meta WhatsApp API route chosen
- [x] Sangam Meta Business Portfolio created
- [x] Sangam Facebook Page created and set as Primary Page
- [x] Sangam WhatsApp number connected (250 business-initiated conversations/day)
- [x] Meta developer app "Sangam Order Desk" created and published Live
- [x] Cloudflare free hosting chosen
- [x] Webhook receiver deployed with database inbox
- [x] Privacy policy page published
- [x] Messages/history/smb\_message\_echoes fields subscribed
- [x] Meta test webhook verified in inbox
- [x] Real WhatsApp message verified in inbox
- [x] Add Meta payment — ₹100 UPI funds added 2026-12-30
- [x] Business verification submitted — In review 2026-12-30 (Meta: ~2 working days)
- [x] Generate permanent system-user token and store as secret (WHATSAPP_TOKEN in Cloudflare, never-expire, verified)

- [x] GitHub private repo created and code/checklist pushed; progress tracked there

## 3. Live inbox dashboard

- [x] Dashboard deployed on Cloudflare via Workers Builds from GitHub (verified live)
- [x] Dashboard key/login protection (verified: unauthorised without key)
- [x] Live inbox list from WhatsApp
- [x] Click message → clean order rows
- [x] Item matching with customer wording kept beside matched item
- [x] Needs confirmation flags with exact questions
- [x] Edit quantity/unit/item before saving (React Order Review: editable subcategory/qty/rate, remove line)
- [x] Save order with status
- [x] Print bill draft
- [x] Merge add-on messages into same order
- [x] Attach customer photos to order for human check (caption + media id captured; viewing needs media download step)
- [x] Voice-note transcription (Cloudflare AI; retest on real voice note pending Deepika confirmation)
- [x] Handwritten list image reading: auto-OCR on webhook stored in inbox + authenticated Re-read photo action (2027-01-01 vision-fallback: Deepika authorised Meta Llama Vision 'agree'; two-pass transcribe+verify chain Llama Vision -> Gemma 4 -> Mistral Small 3.1, unclear flagged, caption dedupe; accuracy to confirm line-by-line in her tab; 2027-01-01 gemini-vision: Deepika accepted Gemini free-tier data use, Gemini 2.5 Flash two-pass primary when GEMINI_API_KEY Worker secret present, Cloudflare chain fallback, health gemini_configured flag; key added, health gemini_configured:true, but re-read still 15 rows missing pickle/ketchup/Harpic, header matched Chalk, FLACHI, paper-glass split; 2027-01-01 gemini-vision-enumerated: serial-number enumeration + gap detection + focused missing-row recovery pass, verify union never shrinks, table-header filter, split-quantity merge, FLACHI->ELAICHI/pickle/ketchup/Harpic aliases, AI-parse row reconciliation, fuzzy-match guard, ocr_read success event with model (Gemini-vs-fallback now provable in System), vision_model+missing_serials in re-read response/UI banner; her re-read retest pending)

## 4. Customer rates and billing

- [x] Customer codes (mapping kept by Sangam, not in chat/memory)
- [x] Previous rate per customer/item shown automatically
- [x] Price-change prompt: store as customer default? Yes/No
- [x] Rate history kept
- [x] GST bill draft with CGST/SGST or IGST
- [ ] Discounts and totals
- [ ] Tally Prime connection against a test copy first
- [ ] Editable Tally GST bill, print before marking done, store bill copy
- [x] Payment status per bill (Unpaid / Part paid / Paid, live 2026-12-30)

## 5. Owner workflow

- [x] Order statuses in dashboard: New → Needs confirmation → Confirmed → Packing → Billed → Delivered / Cancelled, plus payment Unpaid / Part paid / Paid (live 2026-12-30)
- [x] Human confirmation gate for unclear items (Needs confirmation flags, human approves sends)
- [x] Confirmation message draft for customer (exact text shown, human approves before sending; template in Meta review)
- [ ] Customer confirmation of final order
- [ ] Usual-item / missing-usual-item reminders
- [ ] Overdue customer follow-up
- [ ] Monthly payment reminders on WhatsApp (template messages)
- [ ] Roles: owner view vs staff view

## 6. Automated marketing module

- [ ] Choose first win: repeat orders / new customers / offers
- [ ] Customer segments
- [ ] Offer/product update templates approved by Meta
- [ ] Campaign send with opt-out handling
- [ ] Results tracking (sent, read, orders)

## 7. Phone ordering module

- [ ] AI phone-call ordering
- [ ] Call summary into same Order Desk
- [ ] Human confirmation for low-confidence calls

## 8. Pilot and production

- [ ] Pilot with 2–3 real customers
- [ ] Parents use dashboard daily and give corrections
- [ ] Fix aliases/pack questions from real orders
- [ ] Grow to 20–30 customers
- [x] Backup export + restore-test procedure (System tab download; docs/PRODUCTION-HARDENING.md) — first real backup + restore test still to run
- [ ] Error alerts to Deepika (failures now recorded + visible in System tab; push/email alert not yet)
- [ ] Costs tracked (Meta conversations, hosting)
- [ ] Separable modules packaged for reuse/sale to other businesses

## 9. Production-ready bar (every module must pass)

- [ ] Real Sangam data only, no dummy data in production
- [x] Login protection + 12-hour signed session timeout (2026-12-31)
- [ ] Role-based access (owner vs staff)
- [ ] Secrets in Cloudflare/Meta secret storage only, never in code/chat
- [ ] Customer phone numbers/GSTINs never in chat, memory or logs shown to Muse
- [x] Duplicate-message protection (unique message_id, verified)
- [x] D1 write-limit fix (2027-01-01): GET /api/items, /api/inbox, /api/orders, /api/admin/status are read-only (no seeding/inserts/ALTER on fetch or 15s poll); catalogue seeding only via explicit POST /api/admin/seed-catalogue (checks actually-missing names, batched, idempotent); UI loads catalogue once on open, poll refreshes inbox/orders only; backup export is POST. Mock-D1 tests: 0 writes across 12 GETs, seed inserted 633 then 0 on re-run.
- [ ] Webhook signature verification — code live 2026-12-31, activates when Deepika adds META_APP_SECRET Worker secret
- [x] Failed sends/parses recorded + visible in System tab (2026-12-31)
- [ ] Automatic retry queue for failed sends
- [x] On-demand full backup export (System tab, 2026-12-31)
- [ ] Scheduled daily backup + first restore test run
- [ ] Uptime/error alerts to Deepika
- [x] Audit log for orders, status, payment, rates, company name, catalogue, sends, logins, exports (2026-12-31; single shared login, so actor = dashboard user)
- [ ] Meta policy compliance: opt-in, templates, 24-hour window rules
- [x] Privacy policy live at /privacy
- [ ] Data-deletion process documented/tested
- [ ] GST/Tally totals reconciled against real bills before go-live
- [x] One-page parents' how-to written (2026-12-30)
- [ ] Parents practice session done
- [x] Fallback documented (phone orders; messages wait in inbox; docs/PRODUCTION-HARDENING.md)
- [ ] Cost dashboard: Meta conversations, hosting, per-order cost
- [ ] Pilot sign-off by parents before adding more customers
## 10. Remaining blockers needing Deepika (2026-12-31)
- [ ] Add META_APP_SECRET Worker secret (Meta app secret) to switch on webhook signature verification
- [ ] Pack conversions + starting/standard rates for the 2 trial customers
- [ ] Tally test-company details (party/stock/GST ledger names) — test copy only, never live books first
- [ ] Business verification outcome → WhatsApp display name showing in chats
- [ ] Pick 2 trial customers and tell them the WhatsApp number
- [ ] Parents 15-minute practice on the dashboard
- [ ] Approval to clean up test messages/orders before live customers
- [ ] First backup download + restore test into a throwaway database
- [x] Gemini model 404 fixed: primary gemini-3.5-flash-lite, fallback gemini-3.6-flash (2.5 unavailable to new users); meta/count prose guard, prompt only item lines (2027-01-01)
- [x] Gemini fallback reason visible in banner + ocr_failed, flash-lite retry before Cloudflare, Rows Count guard, quantity integrity (customer line wins) (2027-01-01)
- [x] Order Review buttons fixed: in-page forms replace prompt()/confirm() (Add to catalogue, Edit company/Tally, WhatsApp confirm, store-rate checkbox), + Add item blank row, editable item/unit, visible errors (2027-01-01; verify in Deepika tab)
- [x] Add to catalogue + Edit company are centered pop-up modals (details inside pop-up: name/category/unit/aliases/optional billing rate; X/Esc/backdrop close, focus trap, inline errors, toast + row updated) (2027-01-01; verify in Deepika tab)
- [x] Messages tab (WhatsApp-like inbox in Order Desk, DoubleTick/SleekFlow style): chat list latest-first with avatar initials/company/branch/preview/IST time/unread/search, thread bubbles in/out with date separators, photo view, voice play+transcribe, document open, delivery ticks, reply box with server-side 24h-window guard + template warning, outgoing auto-replies/confirmations/templates/manual replies stored in additive chat_messages table, existing inbox backfilled in thread, loading skeletons, mobile single-pane with back button (2027-01-02; verify in Deepika tab)
