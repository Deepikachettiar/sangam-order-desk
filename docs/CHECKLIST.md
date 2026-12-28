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
- [ ] Add Meta payment method (needed to send business-initiated messages)
- [ ] Complete business verification (higher limits, display name trust)
- [ ] Generate permanent system-user token and store as secret (needed to send replies)

- [x] GitHub private repo created and code/checklist pushed; progress tracked there

## 3. Live inbox dashboard

- [x] Dashboard deployed on Cloudflare via Workers Builds from GitHub (verified live)
- [x] Dashboard key/login protection (verified: unauthorised without key)
- [ ] Live inbox list from WhatsApp
- [ ] Click message → clean order rows
- [ ] Item matching with customer wording kept beside matched item
- [ ] Needs confirmation flags with exact questions
- [ ] Edit quantity/unit/item before saving
- [ ] Save order with status
- [ ] Print bill draft
- [ ] Merge add-on messages into same order
- [ ] Attach customer photos to order for human check
- [ ] Voice-note transcription
- [ ] Handwritten list image reading

## 4. Customer rates and billing

- [ ] Customer codes (mapping kept by Sangam, not in chat/memory)
- [ ] Previous rate per customer/item shown automatically
- [ ] Price-change prompt: store as customer default? Yes/No
- [ ] Rate history kept
- [ ] GST bill draft with CGST/SGST or IGST
- [ ] Discounts and totals
- [ ] Tally Prime connection against a test copy first
- [ ] Editable Tally GST bill, print before marking done, store bill copy
- [ ] Payment status per bill

## 5. Owner workflow

- [ ] Order statuses: draft → clarification → confirmed → checked → packed → out for delivery → billed → done
- [ ] Human confirmation gate for unclear items
- [ ] Clarification message draft for customer (human approves before sending)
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
- [ ] Backups and error alerts
- [ ] Costs tracked (Meta conversations, hosting)
- [ ] Separable modules packaged for reuse/sale to other businesses

## 9. Production-ready bar (every module must pass)

- [ ] Real Sangam data only, no dummy data in production
- [ ] Login/key protection, role-based access, session timeout
- [ ] Secrets in Cloudflare/Meta secret storage only, never in code/chat
- [ ] Customer phone numbers/GSTINs never in chat, memory or logs shown to Muse
- [ ] Webhook signature verification and duplicate-message protection
- [ ] Error handling: failed messages retry, nothing silently lost
- [ ] Daily database backup and restore test
- [ ] Uptime/error alerts to Deepika
- [ ] Audit log: who changed rates, orders and bills
- [ ] Meta policy compliance: opt-in, templates, 24-hour window rules
- [ ] Privacy policy and data-deletion process live
- [ ] GST/Tally totals reconciled against real bills before go-live
- [ ] Parents trained, one-page how-to in simple words
- [ ] Support plan: what to do if WhatsApp/Meta/Cloudflare is down
- [ ] Cost dashboard: Meta conversations, hosting, per-order cost
- [ ] Pilot sign-off by parents before adding more customers