// Owner: Navjot
// Task: Real selection service: save a meal choice, skip a day, read my selection (step 2.1)
//       + read my own tiffin and its delivery status (step 3.1)
// Status: done (step 2.1). Plugged into api.js in step 2.9. Screens never import this file,
//         they call getMySelection / submitSelection / skipToday from api.js.
//
// The cutoff is enforced TWICE:
//   1. here, only to show a friendly message early ('cutoff-passed');
//   2. in firestore.rules, which is the real lock (it compares the menu's cutoffTime with
//      the server time). Even if someone edits this file, the rules still refuse.
// The "no selection by the cutoff -> default combo" rule is NOT done here. It is applied when
// staff press "Generate list" (packingListService, step 2.6).

import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore'
import { auth, db } from './firebase.js'
import { ApiError } from './api.js'
import { toDate } from '../utils/dateUtils.js'

function requireUid() {
  const user = auth.currentUser
  if (!user) throw new ApiError('not-allowed', 'Please sign in first')
  return user.uid
}

// Turn Firebase errors into our ApiError codes.
function toApiError(e) {
  if (e instanceof ApiError) return e
  if (e?.code === 'permission-denied') {
    // The rules only refuse a valid-looking selection when the cutoff has passed
    // (or the account is not a student).
    return new ApiError('cutoff-passed', 'Selection window closed for today')
  }
  if (e?.code === 'unavailable') {
    return new ApiError('network', 'Could not reach the server. Check your internet.')
  }
  return new ApiError('unknown', e?.message || 'Something went wrong')
}

// Errors for READING (a refused read is not a cutoff problem).
function toReadError(e) {
  if (e instanceof ApiError) return e
  if (e?.code === 'permission-denied') return new ApiError('not-allowed', 'You are not allowed to see this')
  return toApiError(e)
}

async function loadProfile(uid) {
  const snap = await getDoc(doc(db, 'users', uid))
  if (!snap.exists()) throw new ApiError('not-found', 'Your profile was not found')
  const p = snap.data()
  if (p.role !== 'student') throw new ApiError('not-allowed', 'Only students can choose a meal')
  return p
}

async function loadMenu(menuId) {
  const snap = await getDoc(doc(db, 'menus', menuId))
  if (!snap.exists()) throw new ApiError('not-found', 'There is no menu for today yet')
  return snap.data()
}

// Shared by submit and skip.
async function writeSelection(menuId, optionId) {
  if (!menuId) throw new ApiError('invalid', 'Missing menu')
  const uid = requireUid()
  const skip = optionId === null

  const [profile, menu] = await Promise.all([loadProfile(uid), loadMenu(menuId)])

  const cutoff = toDate(menu.cutoffTime)
  if (!cutoff || cutoff <= new Date()) {
    throw new ApiError('cutoff-passed', 'Selection window closed for today')
  }
  if (!skip && !(menu.options || []).some((o) => o.optionId === optionId)) {
    throw new ApiError('invalid', 'Please pick one of the menu options')
  }

  // The field names and values must match what firestore.rules allows.
  await setDoc(doc(db, 'selections', `${menuId}_${uid}`), {
    studentId: uid,
    menuId,
    optionId: skip ? null : optionId,
    skip,
    submittedAt: serverTimestamp(),
    studentName: profile.name,
    rollNumber: profile.rollNumber,
    block: profile.block,
    roomNumber: profile.roomNumber,
  })

  return { menuId, optionId: skip ? null : optionId, skip, submittedAt: new Date() }
}

/** The signed-in student's selection for a day, or null if they have not chosen. */
export async function getMySelection(menuId) {
  try {
    const uid = requireUid()
    const snap = await getDoc(doc(db, 'selections', `${menuId}_${uid}`))
    if (!snap.exists()) return null
    const d = snap.data()
    return {
      menuId: d.menuId,
      optionId: d.optionId ?? null,
      skip: d.skip === true,
      submittedAt: toDate(d.submittedAt),
    }
  } catch (e) {
    throw toReadError(e)
  }
}

/** My tiffin for a day with its delivery status, or null if there is none (yet). */
export async function getMyTiffin(menuId) {
  try {
    const uid = requireUid()
    const snap = await getDoc(doc(db, 'tiffins', `${menuId}_${uid}`))
    if (!snap.exists()) return null
    const t = snap.data()
    return {
      tiffinId: snap.id,
      optionId: t.optionId ?? null,
      menuId: t.menuId,
      itemSummary: t.itemSummary,
      block: t.block,
      roomNumber: t.roomNumber,
      status: t.status,
      confirmedAt: toDate(t.confirmedAt),
      statusTimes: Object.fromEntries(
        Object.entries(t.statusTimes || {}).map(([k, v]) => [k, toDate(v)]),
      ),
    }
  } catch (e) {
    throw toReadError(e)
  }
}

/** Choose (or change) a meal before the cutoff. */
export async function submitSelection({ menuId, optionId }) {
  try {
    if (typeof optionId !== 'string' || !optionId) {
      throw new ApiError('invalid', 'Please pick one of the menu options')
    }
    return await writeSelection(menuId, optionId)
  } catch (e) {
    throw toApiError(e)
  }
}

/** Mark "Skip today" before the cutoff. */
export async function skipToday(menuId) {
  try {
    return await writeSelection(menuId, null)
  } catch (e) {
    throw toApiError(e)
  }
}