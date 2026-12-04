# Hostel Tiffin Meal Selection & Delivery App

Students pick their lunch items before a daily cutoff; mess staff get an exact block-wise, tiffin-wise packing list; delivery is tracked; complaints and reports are handled in one place. AI/ML: demand forecasting and complaint triage.

**Read [CONTRIBUTING.md](CONTRIBUTING.md) first.**

## Tech stack (free plan, runs locally)
React (Vite) + Tailwind | Firebase Spark plan: Authentication, Firestore, Security Rules | Python FastAPI ML service (runs locally) | Capacitor for Android (later)

No Cloud Functions: see `docs/FREE_PLAN_CHANGES.md`.

## Repository map
| Path | What it is |
|---|---|
| `web-app/` | React front end (student, staff, admin) |
| `web-app/src/services/` | All data logic: selection, packing list, delivery, reports, complaints, api.js |
| `ml-service/` | Python ML microservice (forecasting, complaint NLP, meal assistant) |
| `firestore.rules`, `firestore.indexes.json` | Database security rules (cutoff rule lives here) and indexes |
| `docs/` | SRS, project report, task allocation, diagrams |

## Who owns what
| Member | Focus | Files |
|---|---|---|
| **Navjot** (Lead) | Architecture, hardest logic, ML core, code review | `firestore.rules`, `services/selectionService.js`, `packingListService.js`, `deliveryService.js`, `api.js`, `firebase.js`, `ml-service/app.py`, `ml-service/forecasting/` |
| **Gurleen** | Complaint NLP (+ meal assistant stretch goal) | `ml-service/complaint_nlp/`, `ml-service/meal_assistant/`, `services/complaintService.js` (co-owned with Navjot) |
| **Harleen** | Delivery tracking logic + reports | `hooks/useMenu.js`, `hooks/useSelections.js`, `services/reportService.js`, reviews `firestore.rules` |
| **Mohit** | Login + student screen, in-app notifications, Android packaging | `pages/Login.jsx`, `pages/StudentHome.jsx`, `hooks/useNotifications.js`, `web-app/capacitor.config.json` |
| **Loveleen** | Reusable UI + staff/admin UI | `components/common/*`, `components/staff/PackingList.jsx`, `ComplaintsInbox.jsx`, `components/admin/ReportsDashboard.jsx` |

Files marked `TBD (lead to assign)` in their header still need an owner. Full details and build order: the Team Work Sequence document.
