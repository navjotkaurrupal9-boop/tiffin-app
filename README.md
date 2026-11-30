# Hostel Tiffin Meal Selection & Delivery App

Students pick their lunch items before a daily cutoff; mess staff get an exact block-wise, tiffin-wise packing list; delivery is tracked; complaints and reports are handled in one place. AI/ML: demand forecasting and complaint triage.

**Read [CONTRIBUTING.md](CONTRIBUTING.md) first.**

## Tech stack
React (Vite) + Capacitor for Android | Firebase (Auth, Firestore, Cloud Functions, FCM, Hosting) | Python FastAPI ML service (Render/Railway)

## Repository map
| Path | What it is |
|---|---|
| `web-app/` | React front end (student, staff, admin) |
| `functions/` | Firebase Cloud Functions (cutoff, packing list, notifications, complaints, reports) |
| `ml-service/` | Python ML microservice (forecasting, complaint NLP, meal assistant) |
| `firestore.rules`, `firestore.indexes.json` | Database rules and indexes |
| `docs/` | SRS, project report, task allocation, diagrams |

## Who owns what
| Member | Focus | Files |
|---|---|---|
| **Navjot** (Lead) | Architecture, hardest logic, ML core, code review | `firestore.rules`, `functions/index.js`, `selection.js`, `packingList.js`, `ml-service/app.py`, `ml-service/forecasting/`, `web-app/src/services/api.js` |
| **Gurleen** | Complaint NLP (+ meal assistant stretch goal) | `ml-service/complaint_nlp/`, `ml-service/meal_assistant/`, `functions/complaints.js` (co-owned with Navjot) |
| **Harleen** | Delivery tracking logic + reports | `web-app/src/hooks/useMenu.js`, `useSelections.js`, `functions/reports.js`, reviews `firestore.rules` |
| **Mohit** | Login + student screen, notifications, Android packaging | `pages/Login.jsx`, `pages/StudentHome.jsx`, `functions/notifications.js`, `web-app/capacitor.config.json` |
| **Loveleen** | Reusable UI + staff/admin UI | `components/common/*`, `components/staff/PackingList.jsx`, `ComplaintsInbox.jsx`, `components/admin/ReportsDashboard.jsx` |

Files marked `TBD (lead to assign)` in their header still need an owner. Full details and build order: `docs/Team_Task_Allocation.md`.
