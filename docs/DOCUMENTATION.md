# Lifeline: Documentation

**Live app:** https://lifeline.koro.club · **Presentation:** https://lifeline.koro.club/presentation/ · **Design:** [design.md](design.md)

Lifeline is a Smart Blood Donor & Emergency Management System. Hospitals post emergency blood requests, Lifeline finds compatible, available and eligible donors nearby, ranks them, and keeps every screen updated live.

> **Judges' quick tour (2 minutes)**
> Demo accounts (also one-click buttons on the sign-in page):
>
> | Role | Email | Password |
> |---|---|---|
> | Admin | admin@lifeline.pk | admin123 |
> | Hospital | services@lifeline.pk (also mayo@, jinnah@) | hospital123 |
> | Donor | donor@lifeline.pk | donor123 |
>
> 1. Sign in as **Admin** → **Load demo data**.
> 2. **Find Donors** → click different blood groups and watch the compatibility web.
> 3. In an incognito window sign in as **Hospital** → **New Request** → post a **Critical** request. The admin window gets a live alert.
> 4. In a third window sign in as **Donor**, open the request, press **I can donate** (status becomes Donor Found). As the hospital, press **Mark fulfilled**.
> 5. **Requests** → **Triage board**, **Live Map**, **Donors** (toggle availability, register yourself).

---

## 1. Feature checklist against the marking scheme

| Brief requirement | Marks | Implemented | How to see it |
|---|---|---|---|
| Admin dashboard UI | 5 | ✅ Stat cards, availability by blood group (blood drops), fulfilled vs pending donut, open emergencies | Dashboard |
| Donor registration / profile UI | 4 | ✅ Register/edit modal, availability toggle, eligibility ring, badges, search & filters | Donors |
| Emergency request form | 4 | ✅ Blood group chips, urgency cards, units, hospital, city/area, contact, note, inline validation | New Request |
| Donor search UI | 5 | ✅ Group + city/area, compatibility web, ranked result cards with reasons | Find Donors |
| Navigation, responsive, UX | 7 | ✅ Sign-in / sign-up pages, role-based navigation, sidebar / mobile tab bar, transitions, skeletons, empty states, toasts, dark/light, reduced motion | Everywhere |
| Donor management API | 5 | ✅ CRUD + availability + filters + duplicate check | `/api/donors` |
| Emergency requests API | 5 | ✅ Create, list (urgency-sorted, filters), detail with matches & responses | `/api/requests` |
| Search + blood compatibility | 7 | ✅ Full red-cell compatibility table, availability, 90-day eligibility, distance ranking | `/api/search` |
| Status flow + donor responses | 4 | ✅ Open → Donor Found → Fulfilled / Cancelled, enforced transitions, accept/decline | `/api/requests/:id/status`, `/responses` |
| Validation | 2 | ✅ Server + client, field-level messages | `server/lib/validation.js` |
| Admin statistics | 2 | ✅ Totals, by blood group, by status, by urgency, lives saved | `/api/stats` |

### Extras (beyond the brief)
Accounts with sign-in / sign-up and role permissions · CSV downloads for admins and hospitals · Live updates (SSE) with critical alert sound · Live map · Smart match score (0-100 with reasons) · One-tap WhatsApp / call · Eligibility countdown + badges + lives-saved · Demo seed button · Triage board · Network-pulse heartbeat · Compatibility web · Broadcast animation · Live emergency ticker · Dark/light theme · CI/CD with auto-rollback · 156 automated tests · Presentation page.

---

## 2. Feature walkthrough

### 2.1 Admin dashboard
![Dashboard](../client/public/gifs/01-dashboard.gif)
- **Total donors**, **Ready to donate** (available *and* 90+ days since last donation), **Total requests**, **Fulfilled vs pending**.
- **Availability by blood group**: each drop fills in proportion to ready donors of that group (ready / total shown underneath).
- **Network pulse**: heart rate = 62 + 18 × open critical requests (capped at 150 bpm).
- **Lives saved** = fulfilled units × 3 (one unit can help up to three patients).
- **Load demo data** (Admin only) resets the database to 40 realistic donors and 10 requests.

### 2.2 Find compatible donors
![Find donors](../client/public/gifs/02-find-donors-compatibility.gif)

Choose the patient's blood group. Lines connect every donor group that can give. Results show only **available + eligible** donors, sorted by match score, each tagged **Exact match** or **Compatible**.

| Patient | Can receive from |
|---|---|
| O- | O- |
| O+ | O+, O- |
| A- | A-, O- |
| A+ | A+, A-, O+, O- |
| B- | B-, O- |
| B+ | B+, B-, O+, O- |
| AB- | AB-, A-, B-, O- |
| AB+ | all 8 groups |

### 2.3 Post an emergency request
![Post request](../client/public/gifs/03-post-emergency-request.gif)

Submitting with missing fields shows inline errors. A valid request triggers the broadcast animation (matched donors light up), then opens the request page. Every other open screen gets a live alert.

### 2.4 Live critical alerts
![Live alert](../client/public/gifs/04-live-critical-alert.gif)

Server-Sent Events push `request`, `response`, `donor` and `reset` events. Critical requests show a pulsing alert and a short two-tone sound (toggle with the speaker icon). The ticker under the top bar lists all open emergencies.

### 2.5 Donor responses and the status flow
![Status flow](../client/public/gifs/05-donor-response-and-status-flow.gif)

| From | Allowed to |
|---|---|
| Open | Donor Found, Fulfilled, Cancelled |
| Donor Found | Open, Fulfilled, Cancelled |
| Fulfilled / Cancelled | (final) |

- The first **accepted** response moves Open → Donor Found automatically.
- As **Donor**, choose your profile on the request page and press *I can donate* / *Can't make it*. As Hospital/Admin you can log responses received by phone.
- Incompatible donors, or donors still inside their 90-day window, cannot accept.
- Marking **Fulfilled** adds a donation to each accepted donor and restarts their 90-day countdown.

### 2.6 Triage board
![Triage board](../client/public/gifs/06-triage-board.gif)

Requests page → **Triage board**. Cards slide to their new column when the status changes, including changes made by other users.

### 2.7 Donor registration and profiles
![Donors](../client/public/gifs/07-donor-registration.gif)

Register / edit, toggle availability, see "Can donate in N days" rings, badges (First Drop 1, Life Saver 5, Legend 10 donations), filters and search. Admins can delete donors.

### 2.8 Smart match score
| Part | Points |
|---|---|
| Compatibility | exact group 40, compatible 30 |
| Distance (haversine) | 30 at 0 km, falling to 0 at 50 km |
| Rest since last donation | 10 at 90 days, rising to 20 at 180+ days (or never donated) |
| Urgency boost | Critical 10, High 5 |

Shown as an animated ring with reasons, e.g. *Exact blood group match · 1.8 km away · Never donated before · Critical urgency boost*. Each card has **WhatsApp** (pre-filled emergency message, Pakistani numbers converted to +92) and **Call** buttons.

### 2.9 Live map
Live Map page: open requests as pulsing red pins (bigger when Critical), ready donors as blood-group pins. On a request page, dashed lines connect the hospital to its top matches. Uses Leaflet with free OpenStreetMap tiles (no API key; dark mode is a CSS filter) and built-in coordinates for city areas (Lahore, Karachi, Islamabad, Rawalpindi, Faisalabad), so no paid geocoding is needed.

### 2.10 Responsive design, roles and themes
![Mobile](../client/public/gifs/08-mobile.gif)

### 2.11 Sign in, sign up and permissions
![Login and roles](../client/public/gifs/09-login-and-roles.gif)

- **Sign in** with email and password, or one click on a demo account. **Sign up** as a donor (creates your donor profile) or as a hospital.
- Passwords are hashed with scrypt and a random salt; the session is an httpOnly, SameSite cookie (Secure over HTTPS) stored in the `sessions` table, valid 7 days. Every API route except health, meta and auth requires a session (401 otherwise).

| Action | Admin | Hospital | Donor |
|---|---|---|---|
| View dashboard, requests, search, map, donors | ✅ | ✅ | ✅ |
| Post a request | ✅ | ✅ (stamped with their hospital) | ❌ 403 |
| Change a request's status / log donor responses | ✅ | ✅ own requests only | ❌ |
| Respond to a request | — | — | ✅ for themselves only |
| Register / edit donors | ✅ | ✅ | ✅ own profile only |
| Download CSV (donors, requests, responses) | ✅ everything | ✅ all donors, own requests & responses | ❌ |
| Delete donors, load demo data | ✅ | ❌ | ❌ |

---

## 3. Architecture

```
Browser (React SPA) ──HTTPS──> Apache (lifeline.koro.club) ──> Express :3100 ──> SQLite (/var/lib/lifeline/lifeline.db)
        ▲                                                       │
        └────────────── Server-Sent Events /api/events ◄────────┘
```

- `server/lib/` holds pure, fully unit-tested logic: `bloodgroups.js`, `eligibility.js`, `status.js`, `validation.js`, `matchScore.js`, `geo.js`.
- `server/app.js` holds the REST API and the event hub. `server/db.js` holds the schema.
- `client/src/pages/` has one file per screen. `client/src/components/` holds UI pieces and the animated visualisations (`viz.jsx`: heartbeat, blood drops, compatibility web).

### Data model
- `donors(id, name, phone UNIQUE, blood_group, city, area, lat, lng, last_donation_date, donation_count, available, created_at)`
- `requests(id, blood_group, units, hospital, city, area, lat, lng, urgency, contact, note, status, created_at, updated_at)`
- `responses(id, request_id, donor_id, response accepted|declined, created_at, UNIQUE(request_id, donor_id))`

### API
| Method | Path | Purpose |
|---|---|---|
| GET | /api/donors?bloodGroup&city&available&q | List / filter donors |
| POST | /api/donors | Register donor |
| GET/PUT/DELETE | /api/donors/:id | Read / update / delete donor |
| PATCH | /api/donors/:id/availability | `{available: true/false}` |
| GET | /api/requests?status&urgency&bloodGroup&city | List requests (open first, Critical first) |
| POST | /api/requests | Create request (returns matches) |
| GET | /api/requests/:id | Detail with ranked matches and responses |
| PATCH | /api/requests/:id/status | `{status}` with enforced transitions |
| POST | /api/requests/:id/responses | `{donorId, response}` |
| GET | /api/search?bloodGroup&city&area | Ranked compatible, eligible donors |
| GET | /api/stats | Dashboard statistics |
| GET | /api/events | Live event stream (SSE) |
| POST | /api/admin/seed | Load demo data |
| GET | /api/meta, /api/health | Reference data, health check |

| POST | /api/auth/login, /api/auth/logout | Sign in / out (session cookie) |
| POST | /api/auth/register/donor, /api/auth/register/hospital | Sign up |
| GET | /api/auth/me | Current user (and donor profile) |
| GET | /api/export/donors.csv, requests.csv, responses.csv | CSV downloads (admin, hospital), honour the page filters |

Errors return `{error, fields}` with status 400 (validation), 401 (signed out), 403 (role not allowed), 404 or 409 (duplicate phone/email).

---

## 4. Testing

`npm test` runs **156 tests** (Vitest):

| File | What it covers |
|---|---|
| `server/tests/bloodgroups.test.js` | All 64 donor/patient pairs against an independent truth table, universal donor/recipient, invalid groups |
| `server/tests/eligibility.test.js` | Never donated, 89 vs 90 days, unavailable donors, countdown, badges, lives saved |
| `server/tests/status.test.js` | Every allowed and forbidden status transition |
| `server/tests/validation.test.js` | Required fields, phone formats, units range, urgency, future dates |
| `server/tests/matchScore.test.js` | Score parts, ordering, 100 cap, haversine distances, WhatsApp link |
| `server/tests/auth.test.js` | Password hashing, sessions and cookies, sign-up validation, 401/403 role permissions, donor self-response, reseed keeps staff signed in |
| `server/tests/api.test.js` | Supertest against an in-memory DB: CRUD, duplicates, search, full request lifecycle, stats, seed |
| `client/src/components.test.jsx` | Status stepper, compatibility web lines, client form and login validation, permission helpers |

Coverage: `npm run test:coverage`.

## 5. CI/CD

`.github/workflows/ci-cd.yml`
1. **Test & build** (every push and pull request): `npm ci` → tests with coverage and JUnit report → production build → upload results.
2. **Deploy** (push to `main`, after tests pass): build → rsync to `/opt/lifeline/releases/<commit>` over SSH (deploy key in GitHub secrets) → `deploy/deploy.sh` installs production dependencies, switches the `current` symlink, restarts the systemd service and health-checks it. **If the health check fails it rolls back** to the previous release. Finally the workflow checks `https://lifeline.koro.club/api/health`.

## 6. Hosting

- VPS with Apache serving other sites. Lifeline adds one Apache virtual host (`deploy/apache-lifeline.conf`) proxying to port 3100, with SSE-friendly settings.
- Private Node 22 at `/opt/lifeline/node` so other apps keep their Node version.
- systemd unit `lifeline` (`deploy/lifeline.service`), HTTPS by Let's Encrypt (certbot, Apache plugin).
- The database lives only on the VPS at `/var/lib/lifeline/lifeline.db` and survives deploys.
- One-time setup: `deploy/setup-vps.sh`.

## 7. Run locally
```bash
npm install
npm run dev          # API :3000 + Vite dev server :5173 (proxying /api)
npm test
npm run build && npm start
```
Requires Node.js 22.13 or newer.
