# Free-plan architecture (no Cloud Functions)

We have no card for the paid Firebase Blaze plan, and the project is demoed locally. Cloud Functions cannot be deployed on the free Spark plan, so the logic moved:

| Old file | New place | What changed |
|---|---|---|
| functions/selection.js | firestore.rules + web-app/src/services/selectionService.js | Rules reject a selection written after the menu's cutoff time. The service just saves it. |
| functions/packingList.js | web-app/src/services/packingListService.js | Staff page reads today's selections after cutoff and groups them by block. |
| status-update function | web-app/src/services/deliveryService.js + rules | Rules let only staff/admin change a tiffin's status. |
| functions/reports.js | web-app/src/services/reportService.js | Counts are worked out in the browser. |
| functions/complaints.js | web-app/src/services/complaintService.js | Calls the local ML service and saves the result. |
| functions/notifications.js | web-app/src/hooks/useNotifications.js | In-app alerts from live Firestore updates. No phone push. |
| ml-service/ | unchanged | Run locally with uvicorn on port 8000. |

Still free: Firebase Authentication, Firestore (shared by the whole team), Firestore Security Rules.
Not available: phone push notifications, scheduled jobs (the cutoff countdown on screen replaces reminders).
