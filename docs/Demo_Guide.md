# Delicious Bite - Demo Guide (step 4.6)

Owner: Navjot. Demo runs locally on one laptop. No internet deployment, no paid plan.

## 1. Before the demo (do once, 15 minutes)
1. Pull the latest `main` in GitHub Desktop.
2. In `web-app`: `npm install` (first time only).
3. In `ml-service`: create the venv, `pip install -r requirements.txt`, then train both models once:
   - `python complaint_nlp\train_classifier.py`
   - `python forecasting\train_model.py`
   (`.joblib` files are not in Git, so every laptop trains once.)
4. Firebase console > Firestore > Rules: paste the latest `firestore.rules` and press **Publish**.
5. Create today's menu: log in as admin > Edit menu > add 3 meals and a cutoff time for the demo.
6. Back up the whole project folder (with `.venv` and `.joblib`) to a USB drive.

## 2. Start the demo (2 minutes)
- Double-click `start-demo.bat`. It opens two windows: the ML service (port 8000) and the web app.
- Open http://localhost:5173 in Chrome.
- Quick check of the ML service: http://localhost:8000/docs

## 3. Demo accounts
Login uses the ID plus password (the app adds `@tiffin.app` itself).

| Role | Login ID | Notes |
| --- | --- | --- |
| Student | 3 or 4 students registered through the test register form (for example roll 1001 Block 30, 1002 Block 31, 1007) | Do not use the hand-made `student01` |
| Staff | `staff01` | role `staff` in `users` |
| Admin (warden) | `admin01` | role `admin` in `users` |
Keep passwords on paper or in your phone, never in the repo.

## 4. Demo script (about 8 minutes)
1. **Problem (30 s):** tiffins are packed at breakfast; mess staff do not know who wants what.
2. **Admin:** log in as admin01. Show the menu editor and the cutoff time. Say: in a real hostel the warden also enrols students (see Future Scope).
3. **Student 1001:** log in, choose "Roti + Sabji A", confirm. Show the countdown and the bell reminder. Log out.
4. **Student 1002:** choose Skip. Student 1003: choose nothing (gets the default meal).
5. **Cutoff:** admin sets the cutoff to the past. Student tries to change: refused (TC-02).
6. **Staff:** log in as staff01, press Generate list. Show the block-wise packing list, then Mark packed, then Out for delivery for the block.
7. **Student 1001 again:** show the live tracker and the bell message "out for delivery". Staff press Delivered.
8. **Complaint:** student submits "Rice was cold and late". Staff open the inbox: show the AI category and urgency, reply, resolve. Student sees the reply in My complaints.
9. **Admin dashboard:** show reports and the forecast chart (predicted against actual). Explain: seasonal baseline vs ARIMA chosen per meal by error on a 7-day holdout.
10. **Close:** Future Scope: warden-managed accounts, Android app, meal-assistant chatbot.

## 5. If something goes wrong
| Problem | Fix |
| --- | --- |
| Blank page | Press F12 > Console, read the red error. Restart `npm run dev`. |
| "Could not reach the ML service" | Start it: `uvicorn app:app --reload` in `ml-service` (no space after the colon). Complaints still save without it. |
| "There is no menu for today" | Admin > Edit menu > save today's menu. |
| "You are not allowed..." | The rules are not published. Publish the latest `firestore.rules`. |
| Forecast says model not trained | Run the two train scripts, then restart the ML service. |
| Wrong password | Reset in Firebase console > Authentication. |
