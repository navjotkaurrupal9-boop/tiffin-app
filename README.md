# Delicious Bite (Team: Nav, Gurleen, Harleen, Loveleen, Mohit)

A hostel tiffin app. Students choose lunch before a daily cutoff, mess staff get a
block-wise packing list, students track delivery, and complaints are sorted by AI.
Admin (the warden) manages menus and sees reports and a demand forecast.

Team: Navjot (leader), Loveleen, Gurleen, Harleen, Mohit. BCA AI-ML, Lovely Professional University.

## What it does
- **Student:** daily menu with live countdown, confirm or skip, delivery tracker, in-app notifications, complaints with staff replies.
- **Mess staff:** generate the packing list (default meal for students who did not choose), mark Packed / Out for delivery / Delivered, answer complaints.
- **Admin:** menu and cutoff editor, reports (per meal and block), demand forecast, complaints.
- **AI/ML (Python, FastAPI, local):** complaint classifier with urgency score; per-meal demand forecast (seasonal baseline vs ARIMA).

## Tech
React + Vite + Tailwind, Recharts, Firebase (Auth, Firestore, Security Rules) on the free Spark plan, Python FastAPI + scikit-learn + statsmodels. No Cloud Functions; the cutoff is enforced by `firestore.rules`.

## Run it
1. `cd web-app`, `npm install`, create `.env` with your Firebase keys, `npm run dev` (http://localhost:5173).
2. `cd ml-service`, make a venv, `pip install -r requirements.txt`, train once (`python complaint_nlp\train_classifier.py`, `python forecasting\train_model.py`), then `uvicorn app:app --reload` (http://localhost:8000/docs).
3. Windows shortcut: `start-demo.bat` starts both.
4. Publish `firestore.rules` in the Firebase console.

Step-by-step demo and accounts: `docs/Demo_Guide.md`.

## Folders
| Folder | Contents |
| --- | --- |
| `web-app/src/services` | `api.js` (the only layer screens call) and the real Firebase / ML services |
| `web-app/src/components`, `pages`, `hooks` | Screens by role (student, staff, admin) |
| `ml-service` | FastAPI app, `complaint_nlp`, `forecasting` (models are not in Git) |
| `docs` | Schema, test plan, demo guide, future scope |
| `firestore.rules` | Server-side rules |

## Docs
- `docs/Firestore_Schema.md` - collections and fields
- `docs/Test_Plan.md` - test cases TC-01 to TC-06 and results
- `docs/Demo_Guide.md` - demo script and fixes
- `docs/Future_Scope.md` - warden-managed accounts, Android app, meal-assistant chatbot

## Git rules
One branch per step, pull request, Navjot merges. Never commit `.env`, `.joblib`, `.venv`, `__pycache__`, passwords or TEMP test files.
