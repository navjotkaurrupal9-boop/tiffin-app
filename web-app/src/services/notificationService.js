// Owner: Mohit and Navjot
// Step 4.3: Stored in-app notifications (collection `notifications`).
// - A student READS their own notifications live and marks them read.
// - Staff CREATE them (see deliveryService.js and complaintService.js), through newNotification().
// Rules: firestore.rules > match /notifications/{id} (already published, no change needed).

import {
  collection, doc, onSnapshot, query, serverTimestamp, updateDoc, where,
} from 'firebase/firestore'
import { ApiError } from './api.js'
import { auth, db } from './firebase.js'
import { toDate } from '../utils/dateUtils.js'

export const NOTIFICATION_TYPES = ['reminder', 'cutoff_soon', 'out_for_delivery', 'complaint_response']

/** The data of one notification document. `createdAt` is the server time. */
export function newNotification(studentId, type, message) {
  return { studentId, type, message, read: false, createdAt: serverTimestamp() }
}

/** A fresh, empty notification document reference (use with batch.set). */
export function newNotificationRef() {
  return doc(collection(db, 'notifications'))
}

function toApiError(error) {
  if (error instanceof ApiError) return error
  if (error?.code === 'permission-denied') {
    return new ApiError('not-allowed', 'You are not allowed to read these notifications')
  }
  if (error?.code === 'unavailable') return new ApiError('network', 'Could not reach Firestore.')
  return new ApiError('unknown', error?.message || 'Could not load notifications')
}

/**
 * Live list of the signed-in student's notifications, newest first.
 * Calls onData(list) now and again on every change. Returns an unsubscribe function.
 * Errors go to onError (this function never throws).
 */
export function subscribeMyNotifications(onData, onError) {
  const uid = auth.currentUser?.uid
  if (!uid) {
    onError(new ApiError('not-allowed', 'Please sign in first'))
    return () => {}
  }
  // one where() only, so no Firestore index is needed; sorting is done here
  return onSnapshot(
    query(collection(db, 'notifications'), where('studentId', '==', uid)),
    (snap) => {
      const rows = snap.docs.map((d) => {
        const data = d.data({ serverTimestamps: 'estimate' })
        return {
          id: d.id,
          studentId: data.studentId,
          type: data.type,
          message: data.message,
          read: Boolean(data.read),
          createdAt: toDate(data.createdAt),
        }
      })
      rows.sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0))
      onData(rows)
    },
    (error) => onError(toApiError(error)),
  )
}

/** The student ticks one notification as read. */
export async function markNotificationRead(id) {
  try {
    await updateDoc(doc(db, 'notifications', id), { read: true })
  } catch (error) {
    throw toApiError(error)
  }
}
