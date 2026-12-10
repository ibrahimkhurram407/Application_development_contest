# Lifeline: live demo script (about 8 minutes)

**Before the judge arrives**
- Open **two browser windows side by side** on https://lifeline.koro.club (call them **A** and **B**). Turn your volume up.
- In window A: top bar, choose **Admin**, then press **Load demo data**. This resets everything to the same clean demo state.
- Practise once from start to finish, then press **Load demo data** again just before the real demo.

---

## 1. Introduction (30 s) · window A, Admin
Say: "Lifeline connects hospitals, blood donors and admins. A hospital posts an emergency, the system finds donors whose blood is **compatible**, who are **available** and have **not donated in the last 90 days**, ranks them, and every screen updates **live**. There's no login: this switch at the top changes the role."
- Click **Admin → Hospital → Donor → Admin** to show the menu changing.

## 2. Admin dashboard (1 min) · *Dashboard 5, Admin stats 2*
Point at, in order:
1. The 4 cards: **Total donors**, **Ready to donate**, **Total requests**, **Fulfilled vs pending**.
2. **Donor availability by blood group**: "each drop fills with how many donors of that group can give right now".
3. The **donut**: fulfilled vs pending vs cancelled.
4. **Network pulse** heartbeat: "it beats faster when there are more critical emergencies".
5. **Lives saved** counter and the red **LIVE** ticker of open emergencies at the top.

## 3. Donor registration (1 min) · *Donor UI 4, Donor management 5, Validation*
1. Sidebar, click **Donors**, then **Register donor**.
2. Press **Register as donor** with the form empty: the red field errors appear (validation).
3. Fill in: blood group **O-**, name (your name), phone **03001234567**, city **Lahore**, area **Gulberg**, leave the date empty, Available = Yes. Press **Register as donor**.
4. Show the new card: **Eligible now** ring. Click the **Available** toggle off and on again.
5. Click the pencil on a donor whose ring says e.g. **30d**: "this donor gave blood recently, so they're hidden from search until the countdown ends." Close the edit box.
6. Use the filters (blood group, city, availability) and the search box.

## 4. Search with blood compatibility (1.5 min) · *Search UI 5, Search + compatibility 7 (biggest marks)*
1. Sidebar, click **Find Donors**.
2. Click **A+**: "A+ patients can receive from A+, A-, O+ and O-." Lines appear from those groups.
3. Click **O-**: only one line. "O- patients can only receive O-."
4. Click **AB+**: all 8 lines. "AB+ is the universal recipient."
5. Back to **A+**. Point at a result card: the **score ring**, **Exact match / Compatible** tag, and the **reasons** (distance, last donation). "Only donors who are available *and* past 90 days show up."
6. Change **Area** to Johar Town: the distances and ranking change.
7. Point at the **WhatsApp** and **Call** buttons: "WhatsApp opens with the emergency message already written."

## 5. Post an emergency + live alert (1.5 min) · *Request form 4, Requests 5, live extra*
1. In **window B**, switch to **Hospital** and open the **Dashboard**. Keep window A on the Dashboard too.
2. In window A, click **New Request**.
3. Validation: type **12** in units and press **Post request & find donors**: "Units must be 1 to 10". Change it to **2**.
4. Fill in: blood group **B+**, urgency **Critical**, hospital **Mayo Hospital**, city **Lahore**, area **Gulberg**, contact **03214567890**, note "Road accident". Press **Post request & find donors**.
5. The **broadcast animation** shows the matched donors being alerted.
6. Look at **window B**: a red **Critical** alert has popped up with a sound, and the numbers and ticker updated. "Every open screen gets it live, with no refresh."

## 6. Donor responses and status flow (1.5 min) · *Status + responses 4*
On the request page (window A):
1. Point at the **stepper** at Open, and the list of **Best matched donors** with scores. Point at the small map of matched donors.
2. In **window B**, switch to **Donor**, click the alert's **View →** (or Requests, then this request). In **Select your donor profile…** pick a donor, then press **I can donate**.
3. Back in window A: the status moved to **Donor Found** automatically and the response appears under **Donor responses**.
4. Press **Mark fulfilled**: the stepper completes. "That donor's donation count went up and their 90-day countdown restarted." (Optional: show them on the Donors page with a **90d** ring.)
5. "Once a request is fulfilled it can't be reopened. The server rejects that."

## 7. Requests list, triage board, map (1 min)
1. Click **Requests**: Critical first, with the status and urgency filters.
2. Click **Triage board**: requests sorted into Open / Donor Found / Fulfilled / Cancelled columns. Open another Open request and press **Cancel** in window B: the card slides to Cancelled in window A.
3. Click **Live Map**: pulsing red pins for emergencies, blood-group pins for donors. Click a pin.

## 8. Finish (1 min)
1. Click the **sun/moon** button for the light theme. Optionally, shrink the window or open it on your phone to show the mobile tab bar.
2. Say: "The backend has **134 automated tests**, including all 64 blood-group combinations. GitHub Actions runs them, builds the app and deploys it to our VPS on every push, and rolls back automatically if the new version fails. It's live on HTTPS at lifeline.koro.club, with the database on the server."
3. Open https://lifeline.koro.club/presentation/ if they want the slide summary (use the arrow keys).

---

**If something goes wrong**
- The data looks messy: Admin, then **Load demo data**.
- No live alert: refresh window B (the sidebar should say **Live updates on**).
- No sound: the browser needs one click on the page first, and the speaker icon must not be muted.
