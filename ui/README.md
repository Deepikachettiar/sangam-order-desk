# Sangam Order Desk UI (React)
Separate professional UI. Backend API stays on Cloudflare Worker.
Deploy: Cloudflare Pages > Connect GitHub repo > Root directory `ui` > Build `npm run build` > Output `dist`.
API base is set in src/main.jsx (Worker URL). Dashboard password is entered at login, never stored in code.
