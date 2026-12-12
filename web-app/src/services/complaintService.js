// Owners: Gurleen and Navjot
// Step 3.10: Classify complaints and save them for staff review.

import {
  addDoc, collection, doc, getDoc, getDocs, query, serverTimestamp, where, writeBatch,
} from 'firebase/firestore'
import { ApiError, COMPLAINT_CATEGORIES, COMPLAINT_STATUS } from './api.js'
import { auth, db } from './firebase.js'
import { toDate } from '../utils/dateUtils.js'
import { newNotification, newNotificationRef } from './notificationService.js'

const ML_URL = (import.meta.env.VITE_ML_SERVICE_URL || 'http://localhost:8000').replace(/\/+$/, '')

function requireUid() {
  const uid = auth.currentUser?.uid
  if (!uid) throw new ApiError('not-allowed', 'Please sign in first')
  return uid
}

function asApiError(error) {
  if (error instanceof ApiError) return error
  if (error?.code === 'permission-denied') {
    return new ApiError('not-allowed', 'You are not allowed to access these complaints')
  }
  if (error?.code === 'unavailable') {
    return new ApiError('network', 'Could not reach Firestore. Please try again.')
  }
  return new ApiError('unknown', error?.message || 'Could not save or load the complaints')
}

async function classify(text) {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 4000)

  try {
    const res = await fetch(`${ML_URL}/classify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
      signal: controller.signal,
    })
    if (!res.ok) return {}

    const { aiCategory, urgencyScore } = await res.json()
    if (COMPLAINT_CATEGORIES.includes(aiCategory)
      && Number.isFinite(urgencyScore) && urgencyScore >= 0 && urgencyScore <= 1) {
      return { aiCategory, urgencyScore }
    }
    return {}
  } catch {
    // Staff can review the complaint even if ML is unavailable.
    return {}
  } finally {
    clearTimeout(timeout)
  }
}

function toComplaint(data, complaintId) {
  return {
    ...data,
    complaintId,
    aiCategory: data.aiCategory ?? null,
    urgencyScore: data.urgencyScore ?? null,
    response: data.response ?? '',
    createdAt: toDate(data.createdAt),
    resolvedAt: toDate(data.resolvedAt),
  }
}

export async function submitComplaint({ menuId, tiffinId = null, optionId = null, category, description }) {
  try {
    const studentId = requireUid()
    const text = typeof description === 'string' ? description.trim() : ''
    if (typeof menuId !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(menuId)) {
      throw new ApiError('invalid', 'Please select a meal date')
    }
    if (!COMPLAINT_CATEGORIES.includes(category) || !text) {
      throw new ApiError('invalid', 'Please choose a category and describe the problem')
    }

    const prediction = await classify(text)
    if (requireUid() !== studentId) {
      throw new ApiError('not-allowed', 'Your sign-in changed. Please submit again.')
    }

    const data = {
      studentId, menuId, tiffinId, category, description: text,
      ...(optionId ? { optionId } : {}),
      ...prediction,
      status: COMPLAINT_STATUS.PENDING,
    }
    const ref = await addDoc(collection(db, 'complaints'), { ...data, createdAt: serverTimestamp() })
    return toComplaint({ ...data, createdAt: new Date() }, ref.id)
  } catch (error) {
    throw asApiError(error)
  }
}

async function readComplaints(...filters) {
  try {
    const snap = await getDocs(query(collection(db, 'complaints'), ...filters))
    return snap.docs.map((row) => toComplaint(row.data(), row.id))
      .sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0))
  } catch (error) {
    throw asApiError(error)
  }
}

export async function getMyComplaints() {
  return readComplaints(where('studentId', '==', requireUid()))
}

export async function getAllComplaints({ status } = {}) {
  requireUid()
  if (status === undefined) return readComplaints()
  if (!Object.values(COMPLAINT_STATUS).includes(status)) {
    throw new ApiError('invalid', 'Unknown complaint status')
  }
  return readComplaints(where('status', '==', status))
}

/** Staff can send a response while keeping a complaint pending or resolving it. */
export async function updateComplaint(complaintId, { status, response }) {
  try {
    const uid = requireUid()
    const reply = typeof response === 'string' ? response.trim() : ''
    if (!Object.values(COMPLAINT_STATUS).includes(status)) {
      throw new ApiError('invalid', 'Unknown complaint status')
    }
    const resolved = status === COMPLAINT_STATUS.RESOLVED
    if (resolved && !reply) throw new ApiError('invalid', 'Write a response before resolving')
    const ref = doc(db, 'complaints', complaintId)
    const before = await getDoc(ref)
    if (!before.exists()) throw new ApiError('not-found', 'Complaint not found')

    const batch = writeBatch(db)
    batch.update(ref, {
      status,
      response: reply,
      resolvedBy: resolved ? uid : null,
      resolvedAt: resolved ? serverTimestamp() : null,
    })
    // Step 4.3: tell the student, but only when there is a new reply or it was just resolved
    const old = before.data()
    const studentId = old.studentId
    const changed = reply && (reply !== (old.response ?? '') || (resolved && old.status !== 'resolved'))
    if (studentId && changed) {
      const short = reply.length > 90 ? `${reply.slice(0, 90)}…` : reply
      batch.set(
        newNotificationRef(),
        newNotification(
          studentId,
          'complaint_response',
          resolved ? `Your complaint was resolved: “${short}”` : `Mess staff replied to your complaint: “${short}”`,
        ),
      )
    }
    await batch.commit()
  } catch (error) {
    throw asApiError(error)
  }
}

export async function resolveComplaint(complaintId, response) {
  await updateComplaint(complaintId, { status: COMPLAINT_STATUS.RESOLVED, response })
  try {
    const snap = await getDoc(doc(db, 'complaints', complaintId))
    if (!snap.exists()) throw new ApiError('not-found', 'Complaint not found')
    return toComplaint(snap.data(), snap.id)
  } catch (error) {
    throw asApiError(error)
  }
}