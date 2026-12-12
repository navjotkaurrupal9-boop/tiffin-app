// Owner: Navjot
// Task: Real delivery service: move a tiffin to its next status and record the time (step 3.2)
// Status: done (step 3.2). Plugged into api.js. Screens call updateTiffinStatus /
//         markBlockOutForDelivery from api.js, never this file.
//
// Order is fixed: confirmed -> packed -> out_for_delivery -> delivered (one step at a time).
// firestore.rules enforce the same thing on the server, so staff and admin are the only
// ones who can change a status, and nobody can skip a step.
// Step 4.3: when a tiffin goes out for delivery, the student also gets a notification.

import {
  collection, doc, getDoc, getDocs, query, where, updateDoc, writeBatch, serverTimestamp,
} from 'firebase/firestore'
import { auth, db } from './firebase.js'
import { ApiError } from './api.js'
import { toDate } from '../utils/dateUtils.js'
import { newNotification, newNotificationRef } from './notificationService.js'

const ORDER = ['confirmed', 'packed', 'out_for_delivery', 'delivered']
const TIME_KEY = { packed: 'packedAt', out_for_delivery: 'outForDeliveryAt', delivered: 'deliveredAt' }

function toApiError(e) {
  if (e instanceof ApiError) return e
  if (e?.code === 'permission-denied') {
    return new ApiError('not-allowed', 'Only mess staff can change a delivery status')
  }
  if (e?.code === 'unavailable') return new ApiError('network', 'Could not reach the server. Check your internet.')
  return new ApiError('unknown', e?.message || 'Something went wrong')
}

async function requireStaff() {
  const user = auth.currentUser
  if (!user) throw new ApiError('not-allowed', 'Please sign in first')
  const snap = await getDoc(doc(db, 'users', user.uid))
  const role = snap.exists() ? snap.data().role : null
  if (role !== 'staff' && role !== 'admin') {
    throw new ApiError('not-allowed', 'Only mess staff can change a delivery status')
  }
  return user.uid
}

function outForDelivery(t) {
  return newNotification(
    t.studentId,
    'out_for_delivery',
    `Your tiffin is out for delivery${t.block ? ` to ${t.block}` : ''}. Please be ready to collect it.`,
  )
}

function delivered(t) {
  return newNotification(t.studentId, 'out_for_delivery', 'Your tiffin has been delivered. Enjoy your meal!')
}

// Same row shape as getPackingList.
function rowFromDoc(d) {
  const t = d.data()
  return {
    tiffinId: d.id,
    menuId: t.menuId,
    rollNumber: t.rollNumber,
    studentName: t.studentName,
    block: t.block,
    roomNumber: t.roomNumber,
    optionId: t.optionId,
    itemSummary: t.itemSummary,
    status: t.status,
    statusTimes: Object.fromEntries(Object.entries(t.statusTimes || {}).map(([k, v]) => [k, toDate(v)])),
  }
}

/** Staff: move one tiffin one step forward and save the time. Returns the updated row. */
export async function updateTiffinStatus(tiffinId, newStatus) {
  try {
    const uid = await requireStaff()
    if (!tiffinId) throw new ApiError('invalid', 'Missing tiffin')

    const ref = doc(db, 'tiffins', tiffinId)
    const snap = await getDoc(ref)
    if (!snap.exists()) throw new ApiError('not-found', 'Tiffin not found')

    const from = ORDER.indexOf(snap.data().status)
    const to = ORDER.indexOf(newStatus)
    if (to === -1 || to !== from + 1) {
      throw new ApiError('invalid', 'A tiffin can only move forward one step at a time')
    }

    const changes = {
      status: newStatus,
      [`statusTimes.${TIME_KEY[newStatus]}`]: serverTimestamp(),
      updatedBy: uid,
    }
    const t = snap.data()
    if ((newStatus === 'out_for_delivery' || newStatus === 'delivered') && t.studentId) {
      const batch = writeBatch(db)
      batch.update(ref, changes)
      batch.set(newNotificationRef(), newStatus === 'delivered' ? delivered(t) : outForDelivery(t))
      await batch.commit()
    } else {
      await updateDoc(ref, changes)
    }
    return rowFromDoc(await getDoc(ref))
  } catch (e) {
    throw toApiError(e)
  }
}

/** Staff: the "Mark all as out for delivery" button. Moves every PACKED tiffin of one block. */
export async function markBlockOutForDelivery(menuId, block) {
  try {
    const uid = await requireStaff()
    if (!menuId || !block) throw new ApiError('invalid', 'Missing menu or block')

    const snap = await getDocs(
      query(
        collection(db, 'tiffins'),
        where('menuId', '==', menuId),
        where('block', '==', block),
        where('status', '==', 'packed'),
      ),
    )

    // a batch holds at most 500 writes; each tiffin needs 2 (status + notification)
    for (let i = 0; i < snap.docs.length; i += 200) {
      const batch = writeBatch(db)
      snap.docs.slice(i, i + 200).forEach((d) => {
        batch.update(d.ref, {
          status: 'out_for_delivery',
          'statusTimes.outForDeliveryAt': serverTimestamp(),
          updatedBy: uid,
        })
        if (d.data().studentId) batch.set(newNotificationRef(), outForDelivery(d.data()))
      })
      await batch.commit()
    }
    return { updated: snap.size }
  } catch (e) {
    throw toApiError(e)
  }
}