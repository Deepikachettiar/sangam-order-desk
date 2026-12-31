# Sangam Order Desk — 2-Customer Trial Runbook

## Ready already
- WhatsApp receiving (text, photo, voice), React dashboard (New Orders / All Orders / Order Review / Catalogue / Delivery Status / System), catalogue 155 items + Chettiar own-brand section, AI order parsing with rule fallback, photo view, voice transcription, company/branch tagging with editable Tally name, customer rates + price-change prompt, GST draft, Tally XML export, order + payment statuses, automated replies, confirmation sending inside 24h, approved templates, delivery status tracking.
- Production hardening (2026-12-31): duplicate-webhook protection, 12-hour login sessions, audit log, failure visibility in System tab, full backup export. Webhook signature verification activates once META_APP_SECRET is added (see docs/PRODUCTION-HARDENING.md).

## Before first live customer
1. ~~Templates approved~~ Done 2026-12-30: order_confirmation + payment_reminder Approved/Active.
2. ~~Payment method~~ Done 2026-12-30: ₹100 UPI funds added, no card saved.
3. Business verification submitted 2026-12-30, In review — outcome unlocks display name in chats + higher limits.
3b. Add META_APP_SECRET Worker secret; download first backup from System tab.
4. Pick 2 friendly repeat customers. Tell them: "Order on this WhatsApp number, we will confirm here."
5. Enter each customer's starting rates during first bill (system remembers after).
6. Answer pack questions: Bisleri bottles/case, copier packets/box + default brand/GSM, tissue packets/box, sugar/coffee packet weights.
7. Parents practice: unlock dashboard, click message, check rows, edit rate, save, send confirmation, move status to Packing/Billed/Delivered, mark payment.
8. Fallback: if dashboard down, take order on phone as today; nothing is lost, messages stay in inbox.

## Trial rules (2 weeks)
- Automated acknowledgement/confirmation replies are live; staff still verify every order in the dashboard and approve manual confirmations. Unmatched items are flagged, never guessed.
- Every order also billed in Tally as today; XML import tested on test company first.
- Note every wrong match/spelling; add alias or new item same day.
- Success = 2 customers ordering without phone calls, zero missed orders, parents comfortable.

## Daily check (Deepika, 5 min)
- Inbox cleared? Statuses updated? Payments marked? Any Needs-confirmation stuck?
