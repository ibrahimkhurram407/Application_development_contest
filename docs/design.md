# Smart Blood Donor & Emergency Management System — Design

Status: this is the original design written before the build. It has been implemented and is live at https://lifeline.koro.club. Changes made during the build: accounts with sign-in and sign-up replaced the role switch; the app runs behind the VPS's existing Apache on port 3100 (not Nginx/PM2); the map uses OpenStreetMap tiles; CSV export and text search were added. See [DOCUMENTATION.md](DOCUMENTATION.md) for the final system.

## 1. Product in one line
A web app where donors register and mark themselves available, hospitals post emergency blood requests by urgency, the system finds **compatible** available donors nearby, donors respond, and an admin sees live stats.

*(Original plan: no login, with a role switch. Final build: real accounts for Admin, Hospital and Donor, with server-side permissions.)*

## 2. Screens
| # | Screen | Role | What it shows | Marks it targets |
|---|---|---|---|---|
| 1 | Dashboard | Admin (home) | 4 stat cards (total donors, available donors, total requests, fulfilled vs pending), availability-by-blood-group bar chart (8 groups), latest critical requests | Dashboard 5, Admin stats 2 |
| 2 | Donors | Donor | Register form (name, phone, blood group, city, area, last donation date) + donor list with availability toggle, edit, eligibility badge | Donor UI 4, Donor mgmt 5 |
| 3 | New request | Hospital | Form: blood group, units, hospital, city/area, urgency (Critical/High/Normal), contact; inline validation | Request form 4, Requests 5 |
| 4 | Requests | All | Cards sorted Critical → High → Normal, then newest; status pill; filters by status/urgency | Requests 5 |
| 5 | Request detail | Hospital/Donor | Request info, **matching compatible donors**, donor responses (Accept/Decline), status buttons (Donor Found / Fulfilled / Cancel) | Status+responses 4 |
| 6 | Find donors | All | Pick blood group + city → list of available, eligible compatible donors, each tagged "exact match" or "compatible (O-)" with a short "who can give to whom" legend | Search UI 5, Search+compat 7 |

Navigation: sticky top bar with logo, role switch, and links; collapses to a bottom tab bar on mobile. Toast messages for every save, empty states on every list, loading skeletons. (Nav/responsive/UX 7)

## 3. Visual style and motion (the "stand out" part)
- **Look:** dark-first "medical command centre" theme: near-black navy background (#0B0F1A), glassy cards (blurred, 1px light border), one glowing **blood red #E11D48** accent with a soft red gradient. Light mode toggle included. Font: Inter (self-hosted).
- **Hero / dashboard:** animated count-up stat cards, a pulsing heartbeat (ECG) line drawn with SVG path animation, and a blood-group "drop" grid where each drop fills with liquid to show availability for that group.
- **Page transitions:** shared-layout route transitions (cards slide and fade between screens), staggered list entry.
- **Find donors:** choosing a blood group plays a short "compatibility web" animation: lines connect the recipient chip to every compatible donor group, then matching donor cards fly in ranked.
- **Requests:** Critical requests have a slow red pulse ring; status changes animate along a stepper (Open → Donor Found → Fulfilled) with a checkmark burst on Fulfilled.
- **Micro-interactions:** magnetic/hover-tilt buttons, animated toggles for availability, toast notifications, skeleton loaders, confetti-free but satisfying success states.
- **Responsive:** sidebar on desktop, animated bottom tab bar on mobile. Honours `prefers-reduced-motion`.
- Urgency colours: Critical #EF4444, High #F59E0B, Normal #94A3B8. Status: Open blue, Donor Found violet, Fulfilled green, Cancelled grey.

## 4. Tech stack
- **Frontend:** React 18 + Vite + TypeScript, **Tailwind CSS** for styling, **Framer Motion** for all animation (page transitions, layout animations, gestures), Lucide icons, TanStack Query for API data. Charts are custom SVG animated with Framer Motion (no heavy chart library).
- **Backend:** Node.js 20 + Express (TypeScript-free JS to save effort). Pure business logic in `server/lib/` (compatibility, eligibility, status transitions, validation).
- **Database:** SQLite via `better-sqlite3` (single file, zero setup). Seed script with ~30 donors and ~8 requests.
- **Tests:** Vitest for both sides (logic unit tests, React component tests with Testing Library) + supertest for API.
- **Hosting:** Vite builds static files that Express serves, so it is still one process: a systemd service (private Node 22) on port 3100 behind the VPS's existing Apache, HTTPS via Let's Encrypt.

Why React over plain HTML/CSS: Framer Motion's layout and route animations are what make it look premium, and they would take far more hand-written code in vanilla JS. Cost is a build step, which CI handles.

## 4b. Extra features (chosen by Hameed)
1. **Live updates:** server pushes events over **Server-Sent Events** (`GET /api/events`, no extra library). A new Critical request shows an animated toast + short alert sound on every open screen; request status and dashboard numbers update live.
2. **Map view:** **Leaflet + react-leaflet** with free OpenStreetMap tiles. Requests show as pulsing red pins, matching donors as blood-group pins; clicking a pin opens the card. Coordinates come from a built-in city/area lookup table (no paid geocoding). Distance by the haversine formula.
3. **Smart match score (0–100):** compatibility 40 (exact group 40, compatible 30), distance 30 (0 km = 30, 50+ km = 0), days since last donation 20 (90 days = 10, 180+ = 20), urgency boost 10 for Critical. Each donor card shows the score as an animated ring with the reasons ("Exact match · 3.2 km · last gave 7 months ago").
4. **One-tap contact:** WhatsApp button (`wa.me/<phone>?text=` prefilled: "Urgent: {group} blood needed at {hospital}, {area}. Can you help? Contact {contact}") and a Call button (`tel:`).
5. **Eligibility countdown and badges:** each donor shows "Eligible now" or "Can donate in 23 days" with a progress ring; badges for 1/5/10 donations; a lives-saved counter on the dashboard (fulfilled units × 3, animated count-up).
6. **Demo seed button** (Admin): resets and loads ~40 realistic donors and ~10 requests spread across city areas, so the map and dashboard always look full.
7. **Installable app (PWA):** last priority, only if time and tokens remain.

## 5. Data model
- `donors(id, name, phone, blood_group, city, area, lat, lng, last_donation_date, donation_count, available, created_at)`
- `requests(id, blood_group, units, hospital, city, area, lat, lng, urgency, contact, status, created_at, updated_at)`
- `responses(id, request_id, donor_id, response[accepted|declined], created_at)` unique (request_id, donor_id)

## 6. Core rules
**Compatibility (recipient ← donors who can give):**
O- ← O- · O+ ← O+, O- · A- ← A-, O- · A+ ← A+, A-, O+, O- · B- ← B-, O- · B+ ← B+, B-, O+, O- · AB- ← AB-, A-, B-, O- · AB+ ← all 8.

**Eligibility:** donor is matchable only if `available = true` and last donation is 90+ days ago (or never).

**Search ranking:** by smart match score (section 4b), highest first.

**Status flow:** Open → Donor Found (auto when a donor accepts, or manual) → Fulfilled. Open or Donor Found → Cancelled. Fulfilled and Cancelled are final; any other move returns 400.

**Validation:** phone format, blood group in the 8 valid values, units 1–10, urgency in the 3 values, no future donation date, required fields. Errors return 400 with a field-level message shown inline.

## 7. API
```
GET/POST        /api/donors            (?bloodGroup&city&available)
GET/PUT/DELETE  /api/donors/:id
PATCH           /api/donors/:id/availability
GET/POST        /api/requests          (?status&urgency)
GET             /api/requests/:id      (includes matches + responses)
PATCH           /api/requests/:id/status
POST            /api/requests/:id/responses   {donorId, response}
GET             /api/search?bloodGroup=&city=
GET             /api/stats
GET             /api/events            (Server-Sent Events stream)
POST            /api/admin/seed
```

## 8. Unit and API tests (target ~50 tests)
- `compatibility.test.js`: all 64 recipient/donor pairs against the table above (table-driven), invalid group throws.
- `eligibility.test.js`: never donated, 89 vs 90 days, unavailable donor.
- `matchScore.test.js`: score parts, ordering, distance (haversine) for known city pairs, WhatsApp message builder.
- `status.test.js`: every allowed and forbidden transition.
- `validation.test.js`: each required field, bad phone, bad group, units out of range, future date.
- `components.test.tsx` (Vitest + Testing Library): request form validation messages, compatibility chips render the right groups, status stepper.
- `api.test.js` (supertest, in-memory SQLite): create donor, create request, search returns only compatible+eligible, accept response flips status to Donor Found, stats numbers add up.

## 9. CI/CD (GitHub Actions)
Repo: a new private GitHub repo (e.g. `blood-donor-system`).
1. **CI** on every push and PR: checkout → setup Node 20 → `npm ci` → lint → `npm test` (Vitest, coverage) → `npm run build`.
2. **CD** on push to `main`, only after CI passes: build in Actions → rsync the release to `/opt/lifeline/releases/<sha>` over SSH with a **deploy key** stored as a GitHub secret (not the password) → `npm ci --omit=dev` → switch the `current` symlink → restart → `/api/health` check, with automatic rollback to the previous release if it fails.
3. One-time VPS setup (`deploy/setup-vps.sh`): private Node 22 in /opt/lifeline/node, systemd unit, Apache virtual host for the subdomain, certbot certificate, deploy key.

## 10. Domain
**Chosen: `lifeline.koro.club`** (A record set to the VPS IP by Hameed; I'll confirm it resolves from the VPS during setup).

## 11. Presentation (later)
A short slide deck (about 8 slides): problem, roles, live-demo flow, compatibility logic, architecture, tests and CI/CD, screenshots, link to the live site.

## 12. Build order (fits the 2-hour contest and keeps usage lean)
1. Repo + compatibility/eligibility/status logic with tests.
2. DB, API, seed data.
3. Frontend screens in the order: Requests + form → Find donors → Donors → Dashboard → Request detail.
4. CI workflow → VPS setup → CD → HTTPS.
5. Presentation.
