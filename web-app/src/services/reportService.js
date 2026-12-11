// Owner: Harleen
// Step 3.5: Real report service: read the day's records from Firestore and hand them to reportCalc.js.
// Plugged into api.js by Navjot. Screens call getDailyReport / getComplaintStats from api.js.

import { collection, doc, getDoc, getDocs, query, where } from 'firebase/firestore'
import { auth, db } from './firebase.js'
import { ApiError } from './api.js'
import { computeComplaintStats, computeDailyReport } from '../utils/reportCalc.js'

function toApiError(e) {
  if (e instanceof ApiError) return e
  if (e?.code === 'permission-denied') return new ApiError('not-allowed', 'Only staff and admin can see reports')
  if (e?.code === 'unavailable') return new ApiError('network', 'Could not reach the server. Check your internet.')
  return new ApiError('unknown', e?.message || 'Something went wrong')
}

async function requireStaff() {
  const user = auth.currentUser
  if (!user) throw new ApiError('not-allowed', 'Please sign in first')
  const snap = await getDoc(doc(db, 'users', user.uid))
  const role = snap.exists() ? snap.data().role : null
  if (role !== 'staff' && role !== 'admin') {
    throw new ApiError('not-allowed', 'Only staff and admin can see reports')
  }
}

/** Skip rate, per-block counts and per-meal counts for one day. */
export async function getDailyReport(menuId) {
  try {
    await requireStaff()
    if (!menuId) throw new ApiError('invalid', 'Missing menu')

    const [menuSnap, tiffinSnap, skippedSnap] = await Promise.all([
      getDoc(doc(db, 'menus', menuId)),
      getDocs(query(collection(db, 'tiffins'), where('menuId', '==', menuId))),
      getDocs(query(collection(db, 'selections'), where('menuId', '==', menuId), where('skip', '==', true))),
    ])
    if (!menuSnap.exists()) throw new ApiError('not-found', 'There is no menu for this day')

    const menu = { menuId, options: menuSnap.data().options || [] }
    return computeDailyReport(menu, tiffinSnap.docs.map((d) => d.data()), skippedSnap.size)
  } catch (e) {
    throw toApiError(e)
  }
}

/** Complaint counts by status and category, and a 7-day trend. */
export async function getComplaintStats() {
  try {
    await requireStaff()
    const snap = await getDocs(collection(db, 'complaints'))
    return computeComplaintStats(snap.docs.map((d) => d.data()))
  } catch (e) {
    throw toApiError(e)
  }
}
