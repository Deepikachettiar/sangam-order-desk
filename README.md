# Sangam Order Desk

Production WhatsApp order automation for Sangam Marketing Services, Bengaluru.

Customer WhatsApp order → Meta WhatsApp API → Cloudflare Worker webhook → D1 inbox → Order Desk dashboard → clean order rows, customer-specific rates, bill draft, Tally.

Progress is tracked in [docs/CHECKLIST.md](docs/CHECKLIST.md). Items are ticked only when built and verified.

## Rules
- Real Sangam data only in production.
- Customer codes in the dashboard; code mapping stays with Sangam.
- No customer phone numbers, GSTINs, tokens or secrets in this repository.
- Human confirmation for unclear items. No automatic customer replies without approval.
