# Sangam Order Desk — Production Hardening (2026-12-31)

## What protects production now
- **Duplicate messages:** inbox `message_id` is UNIQUE and inserts use INSERT OR IGNORE; a repeated Meta webhook is received=0 and never re-triggers the automated reply. Delivery statuses are deduplicated per message+status.
- **Webhook signature:** when the `META_APP_SECRET` Worker secret is set, every Meta webhook must carry a valid `x-hub-signature-256` HMAC or it is rejected (401) and logged. Until that secret is added, webhooks are accepted and a warning is recorded in System events (visible in the UI System tab and `/health` as `webhook_signature_configured:false`). **Action for Deepika:** Meta app dashboard → App settings → Basic → App secret → add as Cloudflare Worker secret `META_APP_SECRET` (never in chat/GitHub).
- **Sessions:** dashboard login exchanges the password for a signed 12-hour session token; the password itself is no longer stored in the browser. Expired sessions force a fresh login. Failed logins are logged.
- **Audit log:** order created/merged, order status, payment status, rate changes (old → new, stored-as-default or bill-only), company/Tally name changes, catalogue saves, confirmation/template sends and failures, logins and backup exports are recorded with customer code only (no phone numbers/GSTINs). Latest entries show in the UI **System** tab.
- **Failure visibility:** failed WhatsApp sends, template sends, automated-reply failures, AI-parse fallbacks, invalid signatures and failed logins are recorded as system events instead of being silently swallowed. System tab shows counts, failed deliveries, errors in 24h and recent problems. `/health` reports version and which protections are configured (booleans only, no secrets).

## Backup
1. In the dashboard open **System → Download backup**. This downloads a full JSON export of inbox, orders, catalogue, customer rates, rate history, sender/company mapping, audit log and system events. Keep it somewhere private (it contains customer numbers) — never commit it to GitHub or send it in chat.
2. Take one before the 2-customer trial, then weekly, and before any risky change.
3. Alternative (Deepika, Cloudflare account): `npx wrangler d1 export sangam-order-desk-db --remote --output backup.sql`.

## Restore test (never overwrite production first)
1. Create a throwaway database: `npx wrangler d1 create sangam-order-desk-restore-test`.
2. Import the SQL backup into it: `npx wrangler d1 execute sangam-order-desk-restore-test --remote --file backup.sql` (for the JSON export, re-import table by table with a small script, or prefer the SQL export for restore).
3. Verify counts match the System tab: inbox messages, orders, catalogue items; spot-check one order and one customer rate.
4. Delete the throwaway database after the test. Only if production is truly lost: restore into production from the newest verified backup, then re-check `/health`, login, inbox and one order end to end.

## If something breaks
- Dashboard down / login failing: take orders on the phone as today; WhatsApp messages stay in the inbox and appear when it recovers.
- Confirmations failing: check System tab recent problems + Delivery Status; outside the 24-hour window use the approved template.
- New orders not arriving: check `/health`, then Meta webhook subscription; do not ask customers to keep resending.
