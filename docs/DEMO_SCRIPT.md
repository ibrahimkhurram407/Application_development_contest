# Lifeline: live demo script (about 9 minutes)

**Demo accounts** (there are also one-click buttons on the sign-in page)

| Role | Email | Password |
|---|---|---|
| Admin | admin@lifeline.pk | admin123 |
| Hospital | services@lifeline.pk | hospital123 |
| Donor | donor@lifeline.pk | donor123 |

**Before the judge arrives**
- Open **window A** as a normal Chrome window and **window B** as an **incognito** window. Each window keeps its own sign-in, so they need to be separate. Put them side by side and turn your volume up.
- Open https://lifeline.koro.club in both.
- In window A, sign in as **Admin**, then press **Load demo data** on the Dashboard. This resets all the data to a clean demo state, and you stay signed in.
- Practise once from start to finish. Then press **Load demo data** again just before the real demo.

---

## 1. Sign in and roles (1 min)
Window B is on the sign-in page.
Say: "Lifeline connects hospitals, blood donors and admins. Everyone has an account, and each role sees different screens and is allowed different actions. The server enforces this, not just the screen."
1. Point at the sign-in form and the three **demo accounts**.
2. Click **Create a donor or hospital account** to show sign-up. Switch between **I want to donate** and **I'm a hospital**, then click **Sign in** to go back.
3. Press **Sign in** with the fields empty to show the errors. Type a wrong password to show "Wrong email or password".
4. Click the **Hospital** demo account. Window B is now Services Hospital, and the top right shows the hospital name and a sign-out button.

## 2. Admin dashboard (1 min) · *Dashboard 5, Admin stats 2* · window A (Admin)
Point at, in order:
1. The 4 cards: **Total donors**, **Ready to donate**, **Total requests**, **Fulfilled vs pending**.
2. **Donor availability by blood group**: "each drop fills with how many donors of that group can give right now".
3. The **donut**: fulfilled vs pending vs cancelled.
4. The **network pulse** heartbeat: "it beats faster when there are more critical emergencies".
5. The **Lives saved** counter, and the red **LIVE** ticker of open emergencies at the top.

## 3. Donor management (1 min) · *Donor UI 4, Donor management 5, Validation* · window A
1. Click **Donors**, then **Register donor**. Press **Register as donor** with the form empty to show the field errors.
2. Fill in: blood group **O-**, your name, phone **03001234567**, city **Lahore**, area **Gulberg**. Press **Register as donor**.
3. Show the new card with its **Eligible now** ring. Click its **Available** toggle off and on again.
4. Point at a card with a countdown ring (for example **30d**): "this donor gave blood recently, so they're hidden from search until the countdown ends."
5. Use the filters (blood group, city, availability) and the search box (name, phone, area). "Admins can also delete donors."
6. Click **Download CSV**: the filtered donor list downloads and opens in Excel. (Requests page has **Requests CSV** and **Responses CSV**; hospitals only get their own requests.)

## 4. Search with blood compatibility (1.5 min) · *Search UI 5, Search + compatibility 7, the biggest marks* · window A
1. Click **Find Donors**, then **A+**: "A+ patients can receive from A+, A-, O+ and O-." Lines are drawn from those groups.
2. Click **O-**: only one line. "O- patients can only receive O-."
3. Click **AB+**: all 8 lines. "AB+ is the universal recipient."
4. Go back to **A+**. On a result card, point at the **score ring**, the **Exact match** or **Compatible** tag, and the **reasons**. "Only donors who are available and past their 90 days show up."
5. Change **Area** to Johar Town: the distances and the ranking change.
6. Point at **WhatsApp** and **Call**: "WhatsApp opens with the emergency message already written."

## 5. Hospital posts an emergency, and the live alert (1.5 min) · *Request form 4, Requests 5* · window B (Hospital)
1. Keep window A (Admin) on the **Dashboard** where the judge can see it.
2. In window B, click **New Request**. Point out that **Hospital**, city, area and contact are filled in from the hospital's account.
3. Validation: type **12** in units and press **Post request & find donors**. It shows "Units must be 1 to 10". Change it to **2**.
4. Choose blood group **AB+**, urgency **Critical**, note "Road accident". Press **Post request & find donors**.
5. The **broadcast animation** shows the matched donors being alerted, then the request page opens.
6. **Look at window A**: a red **Critical** alert has popped up with a sound, and the numbers and the ticker have updated. "Every signed-in screen gets it live, with no refresh."

## 6. Donor responds, and the status flow (2 min) · *Status + responses 4*
1. In window B, the request page shows the **stepper** at Open and the **Best matched donors** with their scores, plus a small map of them.
2. In window A, click the sign-out icon (top right), then the **Donor** demo account. Open **Requests** and click the **AB+** request you just posted.
3. The donor sees **"Can you help?"** with their own match details. Press **I can donate**.
4. Look at window B (Hospital): the status moved to **Donor Found** by itself, and the donor appears under **Donor responses**.
5. Point out that the donor has no status buttons and no **New Request** menu item: "donors can only answer for themselves."
6. In window B (Hospital), press **Mark fulfilled**. The stepper completes. "The donor's donation count went up and their 90-day countdown restarted."
7. "Once a request is fulfilled it can't be reopened, and only the hospital that posted it, or an admin, can change it."

## 7. Requests list, triage board, map (1 min) · window B
1. Click **Requests**: Critical first, with the status and urgency filters.
2. Click **Triage board**: Open / Donor Found / Fulfilled / Cancelled columns. Open another **Services Hospital** request that's still Open and press **Cancel**. Go back to the board to see it in Cancelled.
3. Click **Live Map**: pulsing red pins for emergencies and blood-group pins for donors. Click a pin.

## 8. Finish (1 min)
1. Click the **sun/moon** button for the light theme. Optionally shrink the window, or open the site on your phone to show the bottom tab bar.
2. Say: "There are **156 automated tests**, including all 64 blood-group combinations and the login permissions. GitHub Actions runs them, builds the app and deploys it to our VPS on every push. If the new version fails its health check, it rolls back automatically. It's live on HTTPS at lifeline.koro.club, with the database on the server."
3. Open https://lifeline.koro.club/presentation/ if the judge wants the slide summary (use the arrow keys).

---

**If something goes wrong**
- The data looks messy: sign in as Admin, then press **Load demo data**. The demo donor account is recreated, so sign in again as Donor if you were using it.
- No live alert: refresh the window. The sidebar should say **Live updates on**.
- No sound: the browser needs one click on the page first, and the speaker icon must not be muted.
- Certificate warning on your laptop: that's Avast's HTTPS scanning. Use another browser or device, or turn off Avast's Web Shield HTTPS scanning.
