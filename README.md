# Lifeline: Smart Blood Donor & Emergency Management System

Live: **https://lifeline.koro.club**

Lifeline connects **donors**, **hospitals** and **admins**. Hospitals post emergency blood requests by urgency; Lifeline finds donors whose blood group is **compatible**, who are **available** and **eligible** (90 days since last donation), ranks them by a **smart match score**, and updates every open screen **live**.

Everyone signs in. **Admins** see everything, **hospitals** post and manage their own requests, and **donors** keep their profile current and respond. New donors and hospitals can sign up themselves, and the sign-in page has one-click demo accounts:

| Role | Email | Password |
|---|---|---|
| Admin | admin@lifeline.pk | admin123 |
| Hospital | services@lifeline.pk (also mayo@, jinnah@) | hospital123 |
| Donor | donor@lifeline.pk | donor123 |

## Features

### Required by the brief
| Area | What we built | Where |
|---|---|---|
| Donor registration & profile | Register/edit: name, phone, blood group, city, area, last donation date, availability. Delete (admin). Search + filters. | Donors page, `POST/PUT/DELETE /api/donors` |
| Availability | One-tap toggle on each donor card | `PATCH /api/donors/:id/availability` |
| Emergency requests | Blood group, units, hospital, city/area, urgency Critical/High/Normal, contact, note | New Request page, `POST /api/requests` |
| Search with compatibility | Correct red-cell compatibility table (O- universal donor, AB+ universal recipient), filters by city/area, only available + eligible donors | Find Donors page, `GET /api/search` |
| Request status flow | Open → Donor Found → Fulfilled, or Cancelled. Illegal moves rejected (400). | Request detail, `PATCH /api/requests/:id/status` |
| Donor responses | Donors accept/decline; first accept moves request to Donor Found; incompatible/ineligible donors are rejected | `POST /api/requests/:id/responses` |
| Accounts & roles | Sign in / sign up for donors and hospitals, httpOnly session cookie, scrypt-hashed passwords, role-based permissions on every API action | Login page, `/api/auth/*` |
| Admin dashboard | Total donors, ready donors, availability by blood group, total requests, fulfilled vs pending | Dashboard, `GET /api/stats` |
| Validation | Server-side + inline client-side field errors (phone format, units 1-10, valid group, no future dates, duplicates) | `server/lib/validation.js` |

### Extras we added
- **Live updates** (Server-Sent Events): new Critical requests pop up with a sound on every open screen; lists and stats refresh instantly.
- **Live map** (Leaflet + OpenStreetMap): pulsing request pins, donor pins, dashed lines to matched donors.
- **Smart match score 0-100**: compatibility 40 + distance 30 + rest since last donation 20 + urgency 10, with reasons shown on each card.
- **One-tap contact**: WhatsApp with a pre-filled emergency message, and Call.
- **Eligibility countdown & badges**: "Can donate in 23 days" ring, First Drop / Life Saver / Legend badges, lives-saved counter.
- **CSV downloads** (admin & hospital): donors, requests and donor responses, using the current filters; opens cleanly in Excel.
- **Demo seed button** (Admin): 40 donors and 10 requests in one click.
- **Triage board** view: requests move between status columns with a layout animation.
- **Network pulse**: dashboard heartbeat monitor that beats faster as critical emergencies rise.
- **Compatibility web**: animated diagram of which groups can give to the patient.
- **Broadcast animation** when a request is posted, live emergency ticker, dark/light theme, mobile bottom tab bar, reduced-motion support.

## Tech stack
- Frontend: React 19, Vite, Tailwind CSS 4, Framer Motion, TanStack Query, React Router, Leaflet, Lucide icons
- Backend: Node.js 22, Express 5, SQLite (built-in `node:sqlite`), Server-Sent Events
- Tests: Vitest, Supertest, Testing Library (156 tests)
- CI/CD: GitHub Actions (tests + build) → rsync release to VPS over SSH → atomic symlink switch with auto-rollback; systemd + Apache reverse proxy + Let's Encrypt HTTPS

## Run locally
```bash
npm install
npm run dev        # API on :3000 + Vite on :5173
npm test           # all unit, API and component tests
npm run build && npm start   # production build served by Express on :3000
```

## Project structure
```
server/            Express API, SQLite, live events, seed data
  lib/             Pure business logic: compatibility, eligibility, status flow, validation, match score, geo
  tests/           Unit + API tests
client/src/        React app: pages/, components/, lib/
deploy/            VPS setup, deploy script, systemd unit, Nginx config
.github/workflows/ CI/CD pipeline
docs/              Design document, documentation, presentation and GIFs
```
