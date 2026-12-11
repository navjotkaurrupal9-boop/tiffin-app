# Firestore Data Model (step 0.3)

Status: DRAFT v1.0 for the team. Once Navjot freezes it, changes go only through Navjot.
Free plan: no Cloud Functions. The cutoff rule and permissions are enforced by `firestore.rules`.

## 1. Collections at a glance

| Collection | Document ID | What it holds | Who reads | Who writes |
| --- | --- | --- | --- | --- |
| `users` | the Firebase Auth user ID (uid) | one profile per student, staff member and admin | the user themselves; staff and admin read all | the user creates their own student profile; admin edits any |
| `menus` | the date, e.g. `2026-12-10` | one menu per day with its options and cutoff time | everyone signed in | admin only |
| `selections` | `<menuId>_<uid>`, e.g. `2026-12-10_abc123` | a student's choice (or skip) for one day | the student; staff and admin read all | the student, only before the cutoff |
| `tiffins` | same ID as the selection | the physical tiffin and its delivery status | the student (own); staff and admin | staff and admin |
| `complaints` | auto ID | a complaint with the AI category and urgency | the student (own); staff and admin | the student creates; staff and admin resolve |
| `forecasts` | `<menuId>_<optionId>` | predicted against actual demand per option | admin | admin (saved from the ML service result) |
| `notifications` | auto ID | in-app alerts for one student | the student (own) | staff and admin create; the student marks read |
| `settings` | `app` (one document) | global settings such as the no-selection policy | everyone signed in | admin only |

There is no separate attendance collection. Attendance is worked out from `selections` (skip = true means absent).

## 2. Fields

### users/{uid}
| Field | Type | Notes |
| --- | --- | --- |
| `role` | string | `student`, `staff` or `admin` |
| `name` | string | |
| `rollNumber` | string | students only. This is also the tiffin identifier (see 0.5) |
| `staffId` | string | staff and admin only |
| `block` | string | students only, e.g. `Block A` |
| `roomNumber` | string | students only |
| `contact` | string | phone number |
| `createdAt` | timestamp | server time |

Login: Firebase Authentication needs an email, so the app turns a roll number or staff ID into a fake email, `<rollNumber>@tiffin.app`. No mail is ever sent to it. The login screen shows only "roll number or staff ID" and a password.

### menus/{date}
| Field | Type | Notes |
| --- | --- | --- |
| `date` | string | `YYYY-MM-DD`, same as the document ID |
| `cutoffTime` | timestamp | selections after this time are refused by the rules |
| `options` | array of maps | each map: `optionId` (e.g. `roti-sabji-a`), `label` (e.g. `Roti + Sabji A`), `baseItem` (`Roti` or `Rice`), `sabjiItem` |
| `createdBy` | string | admin uid |

Options are stored inside the menu document, not as a subcollection, so one read gives the whole menu. (The project report shows a subcollection. This is simpler for the app and gives the same result.)

### selections/{menuId}_{uid}
| Field | Type | Notes |
| --- | --- | --- |
| `studentId` | string | uid |
| `menuId` | string | the date |
| `optionId` | string or null | null when `skip` is true |
| `skip` | boolean | true means "Skip today" |
| `submittedAt` | timestamp | server time |
| `studentName`, `rollNumber`, `block`, `roomNumber` | strings | copied from the profile so the packing list needs only one query |

The document ID makes "one selection per student per day" automatic: a second submit overwrites the first.

### tiffins/{menuId}_{uid}
| Field | Type | Notes |
| --- | --- | --- |
| `studentId`, `menuId` | strings | |
| `rollNumber`, `block`, `roomNumber`, `studentName` | strings | copied from the profile |
| `optionId` | string | the meal option |
| `itemSummary` | string | e.g. `Roti + Sabji A` |
| `status` | string | `confirmed`, `packed`, `out_for_delivery`, `delivered` |
| `statusTimes` | map of timestamps | keys: `packedAt`, `outForDeliveryAt`, `deliveredAt` |
| `defaultApplied` | boolean | true when the student chose nothing and got the default meal |
| `confirmedAt` | timestamp | when the student chose, or the server time for a default |
| `createdAt` | timestamp | when staff pressed Generate list |
| `updatedBy` | string | staff uid of the last status change |

A skipped selection has no tiffin document.

### complaints/{complaintId}
| Field | Type | Notes |
| --- | --- | --- |
| `studentId` | string | uid |
| `menuId` | string | the date of the meal |
| `tiffinId` | string or null | optional link |
| `optionId` | string | optional ID of the meal option selected in the complaint form |
| `category` | string | chosen by the student: `wrong_item`, `late_delivery`, `quality`, `other` |
| `description` | string | |
| `aiCategory` | string | from the ML service |
| `urgencyScore` | number | 0 to 1, from the ML service |
| `status` | string | `pending` or `resolved` |
| `response` | string | staff reply |
| `resolvedBy` | string | staff uid |
| `createdAt`, `resolvedAt` | timestamps | |

### forecasts/{menuId}_{optionId}
`menuId`, `optionId`, `predictedCount` (number), `actualCount` (number, filled after the day), `modelVersion` (string), `createdAt` (timestamp).

### notifications/{id}
`studentId` (recipient uid), `type` (`reminder`, `cutoff_soon`, `out_for_delivery`, `complaint_response`), `message` (string), `read` (boolean), `createdAt` (timestamp).

### settings/app
`noSelectionPolicy` (`default_combo`, `no_tiffin` or `repeat_yesterday`; decided in step 0.5), `defaultOptionId` (string), `blocks` (array of block names).

## 3. Example documents

```json
// menus/2026-12-10
{
  "date": "2026-12-10",
  "cutoffTime": "2026-12-10T08:00:00+05:30",
  "options": [
    { "optionId": "roti-sabji-a", "label": "Roti + Sabji A", "baseItem": "Roti", "sabjiItem": "Sabji A" },
    { "optionId": "rice-sabji-b", "label": "Rice + Sabji B", "baseItem": "Rice", "sabjiItem": "Sabji B" }
  ],
  "createdBy": "adminUid123"
}
```

```json
// selections/2026-12-10_studentUid456
{
  "studentId": "studentUid456",
  "menuId": "2026-12-10",
  "optionId": "roti-sabji-a",
  "skip": false,
  "submittedAt": "(server time)",
  "studentName": "Example Student",
  "rollNumber": "12507085",
  "block": "Block A",
  "roomNumber": "214"
}
```

## 4. Rules the data model relies on (written in step 0.6)

1. A student can create or change `selections/<menuId>_<their uid>` only while the server time is before that menu's `cutoffTime`.
2. If `skip` is true, `optionId` must be null.
3. A student reads and writes only their own selection, tiffin (read only), complaint and notifications.
4. Only staff and admin change `tiffins.status` and resolve complaints.
5. Only admin writes menus, settings and forecasts. A menu can be created or changed only before its cutoff time.
6. A user cannot change their own `role`.

## 5. Staff and admin accounts

Created by hand in the Firebase console (Authentication, then Add user), using the fake email `<staffId>@tiffin.app`. Then add a `users` document with the same uid and `role` set to `staff` or `admin`.

## 6. Changes

Anyone who needs a new field or collection asks Navjot first. After the freeze, an unannounced change breaks other people's code. 