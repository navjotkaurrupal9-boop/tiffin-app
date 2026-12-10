// Owner: Navjot
// Task: Real menu service: read today's menu from Firestore (step 2.9)
// Status: done (step 2.9). Plugged into api.js. Screens call getTodayMenu from api.js, not from here.
// Saving a menu (admin menu editor) comes later, in step 3.13.

import { doc, getDoc } from 'firebase/firestore'
import { db } from './firebase.js'
import { ApiError } from './api.js'
import { toDate, todayMenuId } from '../utils/dateUtils.js'

/** Today's menu (document menus/<YYYY-MM-DD>), or null if the admin has not published one. */
export async function getTodayMenu() {
  try {
    const menuId = todayMenuId()
    const snap = await getDoc(doc(db, 'menus', menuId))
    if (!snap.exists()) return null
    const m = snap.data()
    return {
      menuId,
      date: menuId,
      cutoffTime: toDate(m.cutoffTime),
      options: Array.isArray(m.options) ? m.options : [],
    }
  } catch (e) {
    if (e instanceof ApiError) throw e
    if (e?.code === 'unavailable') {
      throw new ApiError('network', 'Could not reach the server. Check your internet.')
    }
    if (e?.code === 'permission-denied') {
      throw new ApiError('not-allowed', 'Please sign in to see the menu')
    }
    throw new ApiError('unknown', e?.message || 'Something went wrong')
  }
}