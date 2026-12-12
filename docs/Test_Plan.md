# Delicious Bite - Test Plan and Results (step 4.4)

Owner: whole team (run by Navjot). Run on the demo laptop with `start-demo.bat`.
Accounts and data: see `Demo_Guide.md`. Write PASS or FAIL and the date in the last column.

| # | Test | Steps | Expected result | Result |
| --- | --- | --- | --- | --- |
| TC-01 | Student picks a meal before the cutoff | Log in as a student. Choose a meal. Press Confirm. Reload the page. | "Meal confirmed: <meal>" shows and is still there after reload. Changing the choice before cutoff works. | |
| TC-02 | Selection after the cutoff is refused | Admin sets the cutoff to a past time (or wait for it). Student tries to confirm or change. | Selection is closed. Saving is refused by the server rules, not only hidden in the screen. | |
| TC-03 | Skip a day | Student presses Skip before the cutoff. | "Skip saved for today". The student gets no tiffin in the packing list. | |
| TC-04 | Packing list and delivery tracking | Staff log in, press Generate list. Mark one tiffin Packed, then Out for delivery, then Delivered. Check the student's screen. | The list is grouped by block with roll number, name and room. Student with no choice gets the default meal. The student's tracker moves forward one step at a time; steps cannot be skipped. | |
| TC-05 | Complaint with AI category | Student submits a complaint ("The rice was cold and very late"). Staff open the inbox, reply and press Resolve. | Complaint saves as Pending with an AI category and urgency. Student sees the reply and "Resolved" under My complaints. Works (without AI fields) if the ML service is off. | |
| TC-06 | Admin reports and demand forecast | Admin logs in. Open the dashboard, choose today, then tomorrow. | Reports show counts per meal and per block. Forecast chart shows predicted bars (and actual bars after the list is generated). If the ML service is off, a clear message shows and the rest still works. | |

## Extra checks (added by the team)
| # | Test | Expected result | Result |
| --- | --- | --- | --- |
| X-01 | Notification when a tiffin goes Out for delivery / Delivered | Student's bell shows the message within a few seconds. | |
| X-02 | Reminder and "closing soon" alert | Student without a choice sees a reminder; in the last 30 minutes, "closes in N min". Both disappear after choosing. | |
| X-03 | Roles are separated | A student opening /staff or /admin is sent away; staff cannot choose a meal. | |
| X-04 | Wrong password | Login shows an error message, no blank screen. | |
| X-05 | Admin edits tomorrow's menu | New menu saves with readable meal IDs and a cutoff time. | |

## Known limits (not bugs)
- Free Firebase plan: no push notifications and no Cloud Functions; alerts show inside the app.
- The ML models learn from sample data only; the complaint classifier was checked on a small test set (10 samples, 70%).
- Students cannot sign themselves up in the final design (see `Future_Scope.md`); demo accounts are created by hand.
