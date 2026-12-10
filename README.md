# 🩸 Lifeline: Smart Blood Donor & Emergency Management System

[![CI/CD](https://github.com/ibrahimkhurram407/Application_development_contest/actions/workflows/ci-cd.yml/badge.svg)](https://github.com/ibrahimkhurram407/Application_development_contest/actions/workflows/ci-cd.yml)
![Tests](https://img.shields.io/badge/tests-156%20passing-10B981)
![Stack](https://img.shields.io/badge/stack-React%20·%20Express%20·%20SQLite-E11D48)

| | |
|---|---|
| 🌐 **Live app** | **https://lifeline.koro.club** |
| 🎞️ **Presentation** | https://lifeline.koro.club/presentation/ (use the arrow keys) |
| 📘 **Full documentation** | [docs/DOCUMENTATION.md](docs/DOCUMENTATION.md) |
| 🎬 **Demo script** | [docs/DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md) |
| 📐 **Design** | [docs/design.md](docs/design.md) · 📄 [Contest brief](docs/Application_Development_Contest.docx) |

Hospitals post emergency blood requests. Lifeline finds donors whose blood group is **compatible**, who are **available** and **eligible** (90+ days since their last donation), ranks them with a **smart match score**, and pushes **live alerts** to every signed-in screen. Donors respond, hospitals move the request to Fulfilled, and admins watch it all on the dashboard.

![Dashboard](client/public/gifs/01-dashboard.gif)

---

## 🔑 Sign in (demo accounts)

The sign-in page also has one-click buttons for these accounts.

| Role | Email | Password | What they can do |
|---|---|---|---|
| **Admin** | `admin@lifeline.pk` | `admin123` | Everything: dashboard, all data, delete donors, CSV export, **Load demo data** (reset) |
| **Hospital** | `services@lifeline.pk` | `hospital123` | Post requests, manage **its own** requests, record donor replies, CSV export |
| **Donor** | `donor@lifeline.pk` | `donor123` | Edit **own** profile and availability, respond to requests |

New donors and hospitals can **sign up** themselves.

## ⏱️ 3-minute evaluation path
1. Sign in as **Admin** and press **Load demo data**. Look over the dashboard.
2. Go to **Find Donors** and click A+, then O-, then AB+. Watch the compatibility lines and the ranked donors.
3. In an **incognito** window, sign in as **Hospital** and go to **New Request**. Post a **Critical AB+** request. The admin window gets a live alert.
4. Sign the admin window out, then sign in as **Donor**. Open that request and press **I can donate**. The status becomes **Donor Found**.
5. As the hospital, press **Mark fulfilled**. Then try **Requests → Triage board**, **Live Map**, and **Donors → Download CSV**.

---

## ✅ Marking scheme → where to find it

### Frontend (25)
| Criterion | Marks | Where in the app | Code |
|---|---|---|---|
| Admin dashboard | 5 | Dashboard | [Dashboard.jsx](client/src/pages/Dashboard.jsx), [viz.jsx](client/src/components/viz.jsx) |
| Donor registration / profile UI | 4 | Donors, Sign up | [Donors.jsx](client/src/pages/Donors.jsx), [Auth.jsx](client/src/pages/Auth.jsx) |
| Emergency request form | 4 | New Request | [NewRequest.jsx](client/src/pages/NewRequest.jsx) |
| Donor search UI | 5 | Find Donors | [FindDonors.jsx](client/src/pages/FindDonors.jsx), [DonorCard.jsx](client/src/components/DonorCard.jsx) |
| Navigation, responsive, UX | 7 | Everywhere (sidebar / mobile tab bar, themes) | [Layout.jsx](client/src/components/Layout.jsx), [App.jsx](client/src/App.jsx) |

### Backend (25)
| Criterion | Marks | API | Code | Tests |
|---|---|---|---|---|
| Donor management | 5 | `/api/donors` CRUD, `/availability` | [app.js](server/app.js) | [api.test.js](server/tests/api.test.js) |
| Emergency requests | 5 | `/api/requests` | [app.js](server/app.js) | [api.test.js](server/tests/api.test.js) |
| Search + blood compatibility | 7 | `/api/search` | [bloodgroups.js](server/lib/bloodgroups.js), [eligibility.js](server/lib/eligibility.js), [matchScore.js](server/lib/matchScore.js) | [bloodgroups.test.js](server/tests/bloodgroups.test.js) (all 64 pairs) |
| Status flow + donor responses | 4 | `/api/requests/:id/status`, `/responses` | [status.js](server/lib/status.js) | [status.test.js](server/tests/status.test.js) |
| Validation | 2 | 400 with field errors | [validation.js](server/lib/validation.js) | [validation.test.js](server/tests/validation.test.js) |
| Admin statistics | 2 | `/api/stats` | [app.js](server/app.js) | [api.test.js](server/tests/api.test.js) |

**Blood compatibility used** (patient ← donors who can give): O- ← O- · O+ ← O+, O- · A- ← A-, O- · A+ ← A+, A-, O+, O- · B- ← B-, O- · B+ ← B+, B-, O+, O- · AB- ← AB-, A-, B-, O- · AB+ ← all eight.

**Status flow:** Open → Donor Found (set automatically by the first donor who accepts) → Fulfilled. A request can also be Cancelled from Open or Donor Found. Fulfilled and Cancelled are final, and the API rejects illegal moves.

---

## ⭐ Extras beyond the brief

| Feature | |
|---|---|
| 🔐 **Accounts and permissions** | Sign in and sign up, scrypt-hashed passwords, httpOnly session cookie. Role rules are enforced on the server (401/403). |
| ⚡ **Live updates** | Server-Sent Events. Critical requests trigger a pop-up and a sound on every open screen, and lists and stats refresh instantly. |
| 🎯 **Smart match score (0–100)** | Compatibility 40 + distance 30 + rest since last donation 20 + urgency 10, with the reasons shown on each card. |
| 🗺️ **Live map** | Leaflet + OpenStreetMap (no API key). Pulsing request pins, donor pins, and lines to matched donors. |
| 💬 **One-tap contact** | WhatsApp with a pre-filled emergency message, plus Call. |
| ⏳ **Eligibility countdown and badges** | "Can donate in 23 days" ring, First Drop / Life Saver / Legend badges, lives-saved counter. |
| 📋 **Triage board** | Request cards slide between status columns. Every card has a status track. |
| 📥 **CSV downloads** | Donors, requests and responses for admins and hospitals, following the current filters. |
| 🔎 **Text search** | Search by name, phone, area, city or blood group. |
| 🫀 **Animations with a purpose** | Network-pulse heartbeat (faster when there are more critical emergencies), blood drops that fill to show availability, compatibility web, broadcast animation when a request is posted. |
| 🧪 **156 automated tests + CI/CD** | GitHub Actions runs the tests, builds, and deploys to the VPS over SSH. It rolls back automatically if the health check fails. |
| 🌓 **Polish** | Dark and light themes, mobile tab bar, skeleton loaders, empty states, reduced-motion support, demo-data reset. |

<table>
<tr><td><img src="client/public/gifs/02-find-donors-compatibility.gif" alt="Find donors"><br><sub>Find donors with compatibility</sub></td><td><img src="client/public/gifs/04-live-critical-alert.gif" alt="Live alert"><br><sub>Live critical alert</sub></td></tr>
<tr><td><img src="client/public/gifs/05-donor-response-and-status-flow.gif" alt="Status flow"><br><sub>Donor reply and status flow</sub></td><td><img src="client/public/gifs/09-login-and-roles.gif" alt="Login"><br><sub>Sign in as each role</sub></td></tr>
</table>

More GIFs (request form, triage board, donor registration, mobile) are in [docs/DOCUMENTATION.md](docs/DOCUMENTATION.md).

---

## 🧱 Tech stack and architecture

```
Browser (React SPA) ──HTTPS──► Apache (lifeline.koro.club) ──► Express :3100 ──► SQLite (on the VPS)
        ▲                                                        │
        └──────────────── Server-Sent Events /api/events ◄───────┘
```

- **Frontend:** React 19, Vite, Tailwind CSS 4, Framer Motion, TanStack Query, React Router, Leaflet
- **Backend:** Node.js 22, Express 5, SQLite (built-in `node:sqlite`), Server-Sent Events
- **Tests:** Vitest, Supertest, Testing Library
- **Delivery:** GitHub Actions → rsync over SSH → systemd + Apache + Let's Encrypt

```
server/
  app.js            REST API, permissions, CSV export, live event hub wiring
  auth.js           passwords, sessions, role guards
  db.js  seed.js    schema and migrations, demo data and accounts
  lib/              pure, unit-tested business rules
    bloodgroups.js  eligibility.js  status.js  validation.js  matchScore.js  geo.js  csv.js
  tests/            unit + API tests
client/src/
  pages/            one file per screen (Auth, Dashboard, Donors, FindDonors, NewRequest, Requests, RequestDetail, MapPage)
  components/       Layout, DonorCard, MapView, Ticker, ui (buttons, rings, stepper), viz (heartbeat, drops, compatibility web)
  lib/              API client, auth / live-update store
deploy/             VPS setup, deploy script with rollback, systemd unit, Apache vhost
.github/workflows/  ci-cd.yml
docs/               documentation, demo script, design, contest brief
```

## ▶️ Run it locally

Requires **Node.js 22.13 or newer**.

```bash
npm install
npm run dev                  # API on :3000 + Vite dev server on :5173 → open http://localhost:5173
npm test                     # 156 tests
npm run build && npm start   # production build served by Express on :3000
```

The database (`data/lifeline.db`) is created and filled with demo data on the first start.

## 🚀 CI/CD

[`.github/workflows/ci-cd.yml`](.github/workflows/ci-cd.yml):
1. **Test & build** runs on every push and pull request: `npm ci` → tests with coverage → production build.
2. **Deploy** runs on `main` once tests pass. It builds, rsyncs the release to `/opt/lifeline/releases/<commit>`, then [`deploy.sh`](deploy/deploy.sh) installs dependencies, switches the `current` symlink, restarts the service and health-checks it. **If the check fails, it rolls back to the previous release.** The workflow finishes by checking `https://lifeline.koro.club/api/health`.
