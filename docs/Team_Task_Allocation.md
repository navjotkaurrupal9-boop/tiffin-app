# Team Task Allocation — Hostel Tiffin App (5-Member Team)

**Team Lead:** Navjot
**Members:** Loveleen, Gurleen, Harleen, Mohit, Navjot

---

## 1. Finalized Tech Stack

| Layer | Choice | Why |
|---|---|---|
| Frontend (Web + Android) | React (Vite) → packaged for Android via **Capacitor** | One codebase, no separate native/React Native app needed — saves weeks |
| Backend | **Firebase** (Auth, Firestore, Cloud Functions, FCM) | Fast to build, no server to manage, generous free tier |
| ML/NLP Service | Separate **Python (FastAPI)** microservice, deployed on Render/Railway free tier | Keeps ML work isolated from the main app — Cloud Functions call it over REST |
| Hosting | Firebase Hosting (web) + signed Android build (Capacitor) | Simple, single deploy step |

The ML microservice is intentionally separate from the Firebase Functions codebase — it means the AI/ML work (Python) never blocks or gets blocked by the app work (JavaScript), and vice versa.

---

## 2. Project Folder Structure

```
tiffin-app/
├── web-app/                        # React + Vite frontend
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   │   ├── common/              # Button, Loader, Modal, Navbar
│   │   │   ├── student/             # MenuCard, SelectionForm, StatusTracker, ComplaintForm
│   │   │   ├── staff/               # PackingList, StatusUpdater, ComplaintsInbox
│   │   │   └── admin/               # MenuEditor, CutoffConfig, ReportsDashboard
│   │   ├── pages/                   # StudentHome.jsx, StaffDashboard.jsx, AdminDashboard.jsx, Login.jsx
│   │   ├── services/                # firebase.js, api.js (calls Functions + ML service)
│   │   ├── hooks/                   # useAuth.js, useMenu.js, useSelections.js
│   │   ├── context/                 # AuthContext.jsx
│   │   ├── utils/                   # dateUtils.js, cutoffCheck.js
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── capacitor.config.json         # Android packaging config
│   └── package.json
│
├── functions/                       # Firebase Cloud Functions (Node.js)
│   ├── index.js                     # exports all functions
│   ├── selection.js                 # cutoff enforcement + validate selection
│   ├── packingList.js               # generate packing list at cutoff
│   ├── notifications.js             # FCM triggers (reminders, status updates)
│   ├── complaints.js                # forwards complaint text to ML service, stores result
│   └── reports.js                   # aggregation queries for admin dashboard
│
├── ml-service/                      # Python FastAPI microservice
│   ├── app.py                       # API entrypoint (routes)
│   ├── forecasting/
│   │   ├── data_preprocessing.py
│   │   ├── train_model.py
│   │   └── predict.py
│   ├── complaint_nlp/
│   │   ├── preprocess_text.py
│   │   ├── train_classifier.py
│   │   └── predict.py
│   ├── meal_assistant/              # stretch goal (Component 5)
│   │   ├── intent_classifier.py
│   │   └── sample_phrases.json
│   └── requirements.txt
│
├── firestore.rules
├── firestore.indexes.json
└── README.md
```

---

## 3. Person-by-Person Assignment

### Navjot (Lead) — Architecture, hardest logic, ML core
*Reasoning: eager for complex/new concepts → gets the pieces everyone else's work depends on, plus the core ML model.*

| File(s) | Task |
|---|---|
| `firestore.rules`, schema design | Design and document the Firestore data model (done first — everyone else builds on it) |
| `functions/selection.js` | Server-side cutoff-time enforcement logic |
| `functions/packingList.js` | Packing list auto-generation algorithm (block-wise grouping) |
| `ml-service/forecasting/*` | Meal Demand Forecasting model (Component 1) — baseline → Prophet/ARIMA comparison |
| `web-app/src/services/api.js` | Integration layer connecting the web app, Functions, and ML service |
| — | Code review on all pull requests before merge; sequencing/unblocking the team |

### Gurleen — Interesting, self-contained NLP work
*Reasoning: strong ability but loses interest fast → gets the most novel, visibly "cool" module, broken into short sprints with a demo at the end of each so interest doesn't fade.*

| File(s) | Task |
|---|---|
| `ml-service/complaint_nlp/*` | Complaint Triage & Sentiment Model (Component 2) — text preprocessing → classifier → urgency scoring |
| `functions/complaints.js` (co-owned with Navjot) | Wiring the trained model into the complaint submission flow |
| `ml-service/meal_assistant/*` | **Stretch goal** — NL Meal Selection Assistant (Component 5) prototype, to pick up once complaint NLP is demo-ready, so there's always a "next interesting thing" queued up |

*Suggested cadence: give Gurleen a working demo checkpoint every 3–4 days (e.g., "classify these 10 sample complaints") rather than one long task — visible progress keeps this kind of person engaged.*

### Harleen — Medium complexity, needs time to understand
*Reasoning: capable but works best with room to absorb a module fully → gets one well-scoped, moderately complex area with extra lead time and clear docs to study first, not several small scattered tasks.*

| File(s) | Task |
|---|---|
| `web-app/src/hooks/useSelections.js`, `useMenu.js` | Delivery status tracking logic (Packed → Out for Delivery → Delivered) |
| `functions/reports.js` | Attendance & reporting aggregation (skip rate, per-block counts) |
| `firestore.rules` (review pass with Navjot) | Understanding and sanity-checking access rules before they go live |

*Give her the relevant SRS sections (5, 6.5, 6.7) to read a day before she starts coding — the extra prep time is the point, not a delay.*

### Mohit — Capable with guidance, avoid high complexity
*Reasoning: can execute well but needs a clear path and benefits from AI-assisted coding → gets standard, well-documented UI work with a step-by-step brief for each screen.*

| File(s) | Task |
|---|---|
| `web-app/src/pages/Login.jsx`, `StudentHome.jsx` | Login screen + Student meal-selection screen (UI only, wired to Navjot's/Harleen's hooks) |
| `functions/notifications.js` | FCM notification setup, following Firebase's standard notification guide step-by-step |
| `web-app/capacitor.config.json` + Android build | Capacitor packaging, following Capacitor's official Android guide |

*Give Mohit a written step list for each task (which this plan already breaks down) and encourage him to use an AI coding assistant for boilerplate — that's exactly the workflow he thrives in.*

### Loveleen — Clear, well-defined, AI-generatable tasks
*Reasoning: relies fully on AI for coding → gets tasks with the clearest, most literal specifications (component in, component out), where an AI coding tool can produce correct code from a precise brief with minimal ambiguity.*

| File(s) | Task |
|---|---|
| `web-app/src/components/common/*` | Reusable UI components (Button, Modal, Loader, Navbar) — give her exact props/behavior specs to feed an AI assistant |
| `web-app/src/components/staff/PackingList.jsx`, `ComplaintsInbox.jsx` | Staff-side list/table UIs (display + simple actions) |
| `web-app/src/components/admin/ReportsDashboard.jsx` | Admin charts using a library like Recharts, from a clear "show X chart with Y data" spec |

*For Loveleen's tasks, write the component spec (props, expected output, example data) yourself or as a team before she starts — the clearer the spec, the more reliably AI-generated code will work first try.*

---

## 4. Build Sequence (dependency order)

1. **Navjot** finalizes the Firestore schema and sets up the repo/folder skeleton — nothing else can start cleanly before this.
2. **Mohit** builds Login UI while **Loveleen** builds the common component library, in parallel — neither depends on the schema being finished.
3. **Harleen** and **Navjot** build selection/cutoff logic and hooks together — this becomes the wiring point for Mohit's Student Home screen.
4. **Navjot** builds packing-list generation; **Loveleen** builds the Staff packing-list UI against it once the data shape is confirmed.
5. **Gurleen** starts the complaint NLP model in parallel with the above (independent — she just needs sample complaint text, which the team can write by hand to start).
6. **Harleen** builds delivery tracking + reports; **Loveleen** builds the matching Reports Dashboard UI.
7. **Gurleen + Navjot** wire the trained NLP model into `functions/complaints.js`; **Loveleen** finishes the Complaints Inbox UI.
8. **Navjot** finishes the forecasting model and integrates it into the admin view.
9. **Mohit** handles notifications and Capacitor Android packaging last, once the core screens are stable enough to package.
10. **Gurleen** picks up the Meal Assistant stretch goal (Component 5) only if the schedule allows, using any remaining time.

This keeps everyone building against a stable foundation instead of guessing at each other's data shapes, and puts the highest-uncertainty work (Navjot's architecture, Gurleen's NLP) as early and as parallel as possible.
