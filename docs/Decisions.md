# Team Decisions (step 0.5)

Status: agreed defaults. Change a line here only through Navjot, and tell the team.

## a) What happens when a student makes no selection by the cutoff?
**Default combo.** The student gets the first option on that day's menu.
- Stored in `settings/app`: `noSelectionPolicy = default_combo`, `defaultOptionId = <first option>`.
- When staff press "Generate list", `packingListService.js` (step 2.6) adds a tiffin with the default option for every student who has no selection and did not skip.
- Why: nobody goes without lunch, and the SRS risk table asks for a sensible default.

## b) How is a tiffin identified?
**By the student's roll number.** The packing list shows roll number, name and room.
- The document ID stays `<date>_<uid>`; the roll number is what staff read on screen.
- No QR tags in this version.

## c) Owners of the files that had no owner
| File(s) | Owner |
| --- | --- |
| `services/firebase.js` (done), `hooks/useAuth.js`, `context/AuthContext.jsx`, `utils/dateUtils.js` | Navjot |
| `pages/AdminDashboard.jsx`, `services/deliveryService.js` | Navjot |
| `utils/cutoffCheck.js`, `components/admin/MenuEditor.jsx`, `CutoffConfig.jsx` | Harleen |
| `components/student/MenuCard.jsx`, `SelectionForm.jsx`, `StatusTracker.jsx`, `ComplaintForm.jsx` | Mohit |
| `pages/StaffDashboard.jsx`, `components/staff/StatusUpdater.jsx` | Loveleen |

## d) How do staff and admin accounts get their role?
Navjot creates them by hand in the Firebase console (Authentication, Add user, using `<staffId>@tiffin.app`), then adds a `users` document with the same uid and `role` set to `staff` or `admin`. Students register themselves and are always created as `student`.

## e) Other defaults
- Cutoff time is set per menu by the admin; selections after it are refused by `firestore.rules`.
- Free plan only. No Cloud Functions, no phone push. Notifications are in-app.
- The ML service runs on the demo laptop (port 8000).
