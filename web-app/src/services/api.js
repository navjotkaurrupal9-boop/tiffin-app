// Owner: Navjot
// Task: Single integration layer. Screens and hooks call ONLY these functions.
// Status: done (step 4.2): every part is connected to the real services. Fake data stays only as a fallback (USE_REAL flags).
//
// HOW TO USE (everyone):
//   import { getTodayMenu, submitSelection } from '../services/api'
//   const menu = await getTodayMenu()
//
// RULES
// - Every function returns a Promise. On failure it throws an ApiError with a `code`:
//     'cutoff-passed'    the selection window is closed
//     'not-allowed'      your role may not do this
//     'not-found'        nothing there
//     'invalid'          bad input
//     'network'          could not reach Firebase or the ML service
//     'unknown'          anything else (the message says what happened)
//     'not-implemented'  the real version is not connected yet
// - All dates are plain JS Date objects (never Firestore Timestamps).
// - While USE_FAKE_DATA is true, everything runs on fake in-memory data, so you can build
//   and test your screen today. Real Firebase calls replace the fake parts later; the
//   shapes below do NOT change. Do not change a shape without asking Navjot.
// - Data shapes follow docs/Firestore_Schema.md.
// - Login state (who is signed in, their role) is NOT here. It lives in hooks/useAuth.js (step 1.2).
// - Live in-app notifications are NOT here. They live in hooks/useNotifications.js.

import { todayMenuId } from '../utils/dateUtils.js'
import * as menuService from './menuService.js'
import * as selectionService from './selectionService.js'
import * as packingListService from './packingListService.js'
import * as deliveryService from './deliveryService.js'
import * as reportService from './reportService.js'
import * as complaintService from './complaintService.js'
import * as forecastService from './forecastService.js'

// todayMenuId lives in utils/dateUtils.js; re-exported here so older imports keep working
export { todayMenuId }

export const USE_FAKE_DATA = true

// Which parts talk to the REAL Firebase (step 2.9). Everything not listed here is still fake.
// Only Navjot changes this and commits it. Need fake data again on your own computer while
// testing a screen? Set one to false locally and do NOT commit that change.
//   menu      getTodayMenu
//   selection getMySelection, submitSelection, skipToday
//   packing   generatePackingList, getPackingList, getPackingSummary, updateTiffinStatus, markBlockOutForDelivery
//   reports   getDailyReport, getComplaintStats
//   complaints submitComplaint, getMyComplaints, getAllComplaints, updateComplaint, resolveComplaint
//   forecast  getForecast (local ML service)
export const USE_REAL = { menu: true, selection: true, packing: true, reports: true, complaints: true, forecast: true }

// ---------- shared constants (import these instead of typing the words) ----------
export const ROLES = { STUDENT: 'student', STAFF: 'staff', ADMIN: 'admin' }

export const TIFFIN_STATUS = {
  CONFIRMED: 'confirmed',
  PACKED: 'packed',
  OUT_FOR_DELIVERY: 'out_for_delivery',
  DELIVERED: 'delivered',
}
export const TIFFIN_STATUS_ORDER = ['confirmed', 'packed', 'out_for_delivery', 'delivered']

export const COMPLAINT_STATUS = { PENDING: 'pending', RESOLVED: 'resolved' }
export const COMPLAINT_CATEGORIES = ['wrong_item', 'late_delivery', 'quality', 'other']

export class ApiError extends Error {
  constructor(code, message) {
    super(message)
    this.name = 'ApiError'
    this.code = code
  }
}

// ---------- small helpers ----------
const wait = (ms = 250) => new Promise((resolve) => setTimeout(resolve, ms))
const clone = (value) => structuredClone(value)
const notImplemented = (name) =>
  Promise.reject(new ApiError('not-implemented', `${name} is not connected to Firebase yet`))

// ---------- fake data (only used while USE_FAKE_DATA is true) ----------
const MY_TIFFIN_ID = 'T-MINE'
const HOUR = 60 * 60 * 1000
const fake = {
  cutoffTime: new Date(Date.now() + 1.5 * HOUR),
  options: [
    { optionId: 'roti-sabji-a', label: 'Roti + Sabji A', baseItem: 'Roti', sabjiItem: 'Sabji A' },
    { optionId: 'rice-sabji-b', label: 'Rice + Sabji B', baseItem: 'Rice', sabjiItem: 'Sabji B' },
    { optionId: 'roti-rice-dal', label: 'Roti + Rice + Dal', baseItem: 'Roti + Rice', sabjiItem: 'Dal' },
  ],
  selection: null, // the signed-in student's selection
  skippedByOthers: 2,
  tiffins: [
    ['T-MINE', '12507101', 'Arjun Mehta', 'Block 30', '214', 'roti-sabji-a', 'confirmed'],
    ['T-112', '12507112', 'Kabir Singh', 'Block 30', '216', 'rice-sabji-b', 'packed'],
    ['T-118', '12507118', 'Simran Kaur', 'Block 30', '218', 'roti-sabji-a', 'packed'],
    ['T-125', '12507125', 'Rohan Verma', 'Block 30', '301', 'roti-rice-dal', 'confirmed'],
    ['T-131', '12507131', 'Jasleen Kaur', 'Block 31', '105', 'rice-sabji-b', 'confirmed'],
    ['T-140', '12507140', 'Aman Gill', 'Block 31', '109', 'roti-sabji-a', 'confirmed'],
    ['T-152', '12507152', 'Meera Nair', 'Block 32', '410', 'roti-sabji-a', 'packed'],
  ].map(([tiffinId, rollNumber, studentName, block, roomNumber, optionId, status]) => ({
    tiffinId,
    menuId: todayMenuId(),
    rollNumber,
    studentName,
    block,
    roomNumber,
    optionId,
    itemSummary: '',
    status,
    statusTimes: status === 'packed' ? { packedAt: new Date(Date.now() - 0.5 * HOUR) } : {},
  })),
  complaints: [],
  nextComplaint: 1,
}
const labelFor = (optionId) => fake.options.find((o) => o.optionId === optionId)?.label ?? ''
fake.tiffins.forEach((t) => {
  t.itemSummary = labelFor(t.optionId)
})
const activeTiffins = () =>
  fake.tiffins.filter(
    (t) => t.tiffinId !== MY_TIFFIN_ID || (fake.selection !== null && !fake.selection.skip),
  )
const pastDay = (daysAgo) => new Date(Date.now() - daysAgo * 24 * HOUR)
fake.complaints.push(
  {
    complaintId: 'C-0',
    studentId: 'fake-other-student',
    menuId: todayMenuId(),
    tiffinId: 'T-112',
    category: 'wrong_item',
    description: 'I chose rice but got roti.',
    aiCategory: 'wrong_item',
    urgencyScore: 0.7,
    status: 'pending',
    response: '',
    createdAt: pastDay(1),
  },
  {
    complaintId: 'C-00',
    studentId: 'fake-other-student',
    menuId: todayMenuId(),
    tiffinId: null,
    category: 'late_delivery',
    description: 'Tiffin reached the block very late.',
    aiCategory: 'late_delivery',
    urgencyScore: 0.4,
    status: 'resolved',
    response: 'Delivery route changed.',
    createdAt: pastDay(3),
  },
)

// Testing helpers for fake mode only. Example: fakeControls.closeCutoff() lets you see the
// "Selection window closed" screen (test case TC-02) without waiting for 11 AM.
export const fakeControls = {
  closeCutoff() {
    fake.cutoffTime = new Date(Date.now() - 1000)
  },
  openCutoff() {
    fake.cutoffTime = new Date(Date.now() + 1.5 * HOUR)
  },
  // Fake mode only: move MY tiffin one step forward (confirmed -> packed -> out_for_delivery -> delivered)
  advanceMyTiffin() {
    const mine = fake.tiffins.find((t) => t.tiffinId === MY_TIFFIN_ID)
    const next = TIFFIN_STATUS_ORDER[TIFFIN_STATUS_ORDER.indexOf(mine.status) + 1]
    if (!next) return mine.status
    const timeKey = { packed: 'packedAt', out_for_delivery: 'outForDeliveryAt', delivered: 'deliveredAt' }[next]
    mine.status = next
    mine.statusTimes[timeKey] = new Date()
    return next
  },
}

if (import.meta.env.DEV) window.fakeControls = fakeControls

// =====================================================================================
// MENU
// =====================================================================================

/**
 * Today's menu. Used by: student home, menu editor.
 * @returns {Promise<{menuId: string, date: string, cutoffTime: Date,
 *   options: {optionId: string, label: string, baseItem: string, sabjiItem: string}[]} | null>}
 *   null when the admin has not published a menu yet.
 * Real version: Firestore menus/<date> (step 2.2 / 2.9).
 */
export async function getTodayMenu() {
  if (USE_REAL.menu) return menuService.getTodayMenu()
  if (USE_FAKE_DATA) {
    await wait()
    return {
      menuId: todayMenuId(),
      date: todayMenuId(),
      cutoffTime: fake.cutoffTime,
      options: clone(fake.options),
    }
  }
  return notImplemented('getTodayMenu')
}

export async function getMenu(menuId) {
  if (USE_REAL.menu) return menuService.getMenu(menuId)
  return menuId === todayMenuId() ? getTodayMenu() : null
}

/**
 * Admin: create or replace a day's menu and its cutoff time.
 * @param {{menuId: string, cutoffTime: Date, options: {optionId: string, label: string,
 *   baseItem: string, sabjiItem: string}[]}} menu
 * @returns {Promise<{menuId: string, date: string, cutoffTime: Date, options: object[]}>}
 * Errors: 'invalid', 'not-allowed' (non-admin).
 * Real version: Firestore menus/<date> (step 3.13).
 */
export async function saveMenu(menu) {
  if (USE_REAL.menu) return menuService.saveMenu(menu)
  if (USE_FAKE_DATA) {
    await wait()
    if (!(menu?.cutoffTime instanceof Date) || !Array.isArray(menu.options) || menu.options.length === 0) {
      throw new ApiError('invalid', 'A menu needs a cutoff time and at least one option')
    }
    fake.cutoffTime = menu.cutoffTime
    fake.options = clone(menu.options)
    return { menuId: menu.menuId, date: menu.menuId, cutoffTime: menu.cutoffTime, options: clone(menu.options) }
  }
  return notImplemented('saveMenu')
}

// =====================================================================================
// STUDENT: selection and own tiffin
// =====================================================================================

/**
 * The signed-in student's selection for a day.
 * @param {string} menuId
 * @returns {Promise<{menuId: string, optionId: string | null, skip: boolean, submittedAt: Date} | null>}
 *   null when the student has not chosen yet.
 * Real version: Firestore selections/<menuId>_<uid> (step 2.3).
 */
export async function getMySelection(menuId) {
  if (USE_REAL.selection) return selectionService.getMySelection(menuId)
  if (USE_FAKE_DATA) {
    await wait()
    return fake.selection && fake.selection.menuId === menuId ? clone(fake.selection) : null
  }
  return notImplemented('getMySelection')
}

/**
 * Student: choose a meal. Can be called again to change the choice before the cutoff.
 * @param {{menuId: string, optionId: string}} input
 * @returns {Promise<{menuId: string, optionId: string, skip: false, submittedAt: Date}>}
 * Errors: 'cutoff-passed' (show "Selection window closed for today"), 'invalid', 'not-allowed'.
 * Real version: firestore.rules enforce the cutoff (step 2.1).
 */
export async function submitSelection({ menuId, optionId }) {
  if (USE_REAL.selection) return selectionService.submitSelection({ menuId, optionId })
  if (USE_FAKE_DATA) {
    await wait()
    if (fake.cutoffTime <= new Date()) {
      throw new ApiError('cutoff-passed', 'Selection window closed for today')
    }
    if (!menuId || !fake.options.some((o) => o.optionId === optionId)) {
      throw new ApiError('invalid', 'Please pick one of the menu options')
    }
    fake.selection = { menuId, optionId, skip: false, submittedAt: new Date() }
    const mine = fake.tiffins.find((t) => t.tiffinId === MY_TIFFIN_ID)
    mine.optionId = optionId
    mine.itemSummary = labelFor(optionId)
    return clone(fake.selection)
  }
  return notImplemented('submitSelection')
}

/**
 * Student: mark "Skip today". No tiffin is created for a skipped day.
 * @param {string} menuId
 * @returns {Promise<{menuId: string, optionId: null, skip: true, submittedAt: Date}>}
 * Errors: 'cutoff-passed', 'invalid'.
 * Real version: same service as submitSelection (step 2.1).
 */
export async function skipToday(menuId) {
  if (USE_REAL.selection) return selectionService.skipToday(menuId)
  if (USE_FAKE_DATA) {
    await wait()
    if (fake.cutoffTime <= new Date()) {
      throw new ApiError('cutoff-passed', 'Selection window closed for today')
    }
    if (!menuId) throw new ApiError('invalid', 'Missing menu')
    fake.selection = { menuId, optionId: null, skip: true, submittedAt: new Date() }
    return clone(fake.selection)
  }
  return notImplemented('skipToday')
}

/**
 * Student: my tiffin for a day, with delivery status. Used by the delivery tracker.
 * @param {string} menuId
 * @returns {Promise<{tiffinId: string, menuId: string, itemSummary: string, block: string,
 *   roomNumber: string, status: 'confirmed'|'packed'|'out_for_delivery'|'delivered',
 *   confirmedAt: Date, statusTimes: {packedAt?: Date, outForDeliveryAt?: Date, deliveredAt?: Date}} | null>}
 *   null when the student skipped or has not chosen.
 * Real version: Firestore tiffins/<menuId>_<uid> (step 3.1). The 'live' part is the hook polling this every 10 s.
 */
export async function getMyTiffin(menuId) {
  if (USE_REAL.selection) return selectionService.getMyTiffin(menuId)
  if (USE_FAKE_DATA) {
    await wait()
    if (!fake.selection || fake.selection.skip || fake.selection.menuId !== menuId) return null
    const mine = fake.tiffins.find((t) => t.tiffinId === MY_TIFFIN_ID)
    return { ...clone(mine), confirmedAt: fake.selection.submittedAt }
  }
  return notImplemented('getMyTiffin')
}

// =====================================================================================
// STAFF: packing list and delivery
// =====================================================================================

/**
 * Staff: build today's tiffin records from the saved selections (after the cutoff).
 * Students with no selection get the default option from settings/app (decision 0.5a).
 * @param {string} menuId
 * @returns {Promise<{created: number, defaultsApplied: number}>}
 * Errors: 'not-allowed' (students), 'invalid' (cutoff has not passed yet).
 * Real version: packingListService (step 2.6).
 */
export async function generatePackingList(menuId) {
  if (USE_REAL.packing) return packingListService.generatePackingList(menuId)
  if (USE_FAKE_DATA) {
    await wait()
    if (!menuId) throw new ApiError('invalid', 'Missing menu')
    return { created: activeTiffins().length, defaultsApplied: 0 }
  }
  return notImplemented('generatePackingList')
}

/**
 * Staff: the packing list, optionally for one block.
 * @param {string} menuId
 * @param {string} [block] e.g. 'Block 30'. Leave out (or 'all') for every block.
 * @returns {Promise<{tiffinId: string, menuId: string, rollNumber: string, studentName: string,
 *   block: string, roomNumber: string, optionId: string, itemSummary: string,
 *   status: 'confirmed'|'packed'|'out_for_delivery'|'delivered', statusTimes: object}[]>}
 * Real version: Firestore tiffins where menuId == ... (step 2.6).
 */
export async function getPackingList(menuId, block) {
  if (USE_REAL.packing) return packingListService.getPackingList(menuId, block)
  if (USE_FAKE_DATA) {
    await wait()
    const rows = activeTiffins().filter(
      (t) => t.menuId === menuId && (!block || block === 'all' || t.block === block),
    )
    return clone(rows).sort((a, b) => a.rollNumber.localeCompare(b.rollNumber))
  }
  return notImplemented('getPackingList')
}

/**
 * Staff: numbers for the packing-list header cards.
 * @param {string} menuId
 * @returns {Promise<{total: number, skipped: number,
 *   byStatus: {confirmed: number, packed: number, out_for_delivery: number, delivered: number},
 *   perOption: {optionId: string, label: string, count: number}[],
 *   perBlock: {block: string, count: number}[]}>}
 * Real version: packingListService (step 2.6).
 */
export async function getPackingSummary(menuId) {
  if (USE_REAL.packing) return packingListService.getPackingSummary(menuId)
  if (USE_FAKE_DATA) {
    await wait()
    const rows = activeTiffins().filter((t) => t.menuId === menuId)
    const byStatus = { confirmed: 0, packed: 0, out_for_delivery: 0, delivered: 0 }
    rows.forEach((t) => {
      byStatus[t.status] += 1
    })
    const perOption = fake.options.map((o) => ({
      optionId: o.optionId,
      label: o.label,
      count: rows.filter((t) => t.optionId === o.optionId).length,
    }))
    const blocks = [...new Set(rows.map((t) => t.block))].sort()
    const perBlock = blocks.map((b) => ({ block: b, count: rows.filter((t) => t.block === b).length }))
    const skipped = fake.skippedByOthers + (fake.selection?.skip ? 1 : 0)
    return { total: rows.length, skipped, byStatus, perOption, perBlock }
  }
  return notImplemented('getPackingSummary')
}

/**
 * Staff: move one tiffin to the next status. Only one step forward is allowed:
 * confirmed -> packed -> out_for_delivery -> delivered. The time is recorded automatically.
 * @param {string} tiffinId
 * @param {'packed'|'out_for_delivery'|'delivered'} newStatus
 * @returns {Promise<object>} the updated tiffin (same shape as a getPackingList row)
 * Errors: 'not-found', 'invalid', 'not-allowed'.
 * Real version: deliveryService (step 3.2).
 */
export async function updateTiffinStatus(tiffinId, newStatus) {
  if (USE_REAL.packing) return deliveryService.updateTiffinStatus(tiffinId, newStatus)
  if (USE_FAKE_DATA) {
    await wait()
    const tiffin = fake.tiffins.find((t) => t.tiffinId === tiffinId)
    if (!tiffin) throw new ApiError('not-found', 'Tiffin not found')
    const from = TIFFIN_STATUS_ORDER.indexOf(tiffin.status)
    const to = TIFFIN_STATUS_ORDER.indexOf(newStatus)
    if (to === -1 || to !== from + 1) {
      throw new ApiError('invalid', 'A tiffin can only move forward one step at a time')
    }
    const timeKey = { packed: 'packedAt', out_for_delivery: 'outForDeliveryAt', delivered: 'deliveredAt' }[newStatus]
    tiffin.status = newStatus
    tiffin.statusTimes[timeKey] = new Date()
    return clone(tiffin)
  }
  return notImplemented('updateTiffinStatus')
}

/**
 * Staff: the "Mark all as out for delivery" button. Moves every PACKED tiffin of a block forward.
 * @param {string} menuId
 * @param {string} block e.g. 'Block 30'
 * @returns {Promise<{updated: number}>}
 * Real version: deliveryService (step 3.2).
 */
export async function markBlockOutForDelivery(menuId, block) {
  if (USE_REAL.packing) return deliveryService.markBlockOutForDelivery(menuId, block)
  if (USE_FAKE_DATA) {
    await wait()
    const rows = activeTiffins().filter(
      (t) => t.menuId === menuId && t.block === block && t.status === 'packed',
    )
    rows.forEach((t) => {
      t.status = 'out_for_delivery'
      t.statusTimes.outForDeliveryAt = new Date()
    })
    return { updated: rows.length }
  }
  return notImplemented('markBlockOutForDelivery')
}

// =====================================================================================
// COMPLAINTS
// =====================================================================================

/**
 * Student: file a complaint. The AI category and urgency are added automatically.
 * @param {{menuId: string, tiffinId?: string | null, optionId?: string | null, category: 'wrong_item'|'late_delivery'|'quality'|'other',
 *   description: string}} input
 * @returns {Promise<{complaintId: string, studentId: string, menuId: string, tiffinId: string | null,
 *   category: string, description: string, aiCategory: string | null, urgencyScore: number | null,
 *   status: 'pending', response: string, createdAt: Date}>}
 * If ML is unavailable, Firestore still saves the complaint without the AI fields.
 * Real version: complaintService (step 3.10).
 */
export async function submitComplaint({ menuId, tiffinId = null, optionId = null, category, description }) {
  if (USE_REAL.complaints) return complaintService.submitComplaint({ menuId, tiffinId, optionId, category, description })
  if (USE_FAKE_DATA) {
    await wait()
    if (!COMPLAINT_CATEGORIES.includes(category) || !description?.trim()) {
      throw new ApiError('invalid', 'Please choose a category and describe the problem')
    }
    const complaint = {
      complaintId: `C-${fake.nextComplaint++}`,
      studentId: 'fake-student',
      menuId,
      tiffinId,
      optionId,
      category,
      description: description.trim(),
      aiCategory: category,
      urgencyScore: 0.5,
      status: 'pending',
      response: '',
      createdAt: new Date(),
    }
    fake.complaints.unshift(complaint)
    return clone(complaint)
  }
  return notImplemented('submitComplaint')
}

/**
 * Student: my own complaints, newest first.
 * @returns {Promise<object[]>} same shape as submitComplaint's result
 * Real version: complaintService (step 3.10).
 */
export async function getMyComplaints() {
  if (USE_REAL.complaints) return complaintService.getMyComplaints()
  if (USE_FAKE_DATA) {
    await wait()
    return clone(fake.complaints.filter((c) => c.studentId === 'fake-student'))
  }
  return notImplemented('getMyComplaints')
}

/**
 * Staff/admin: all complaints, newest first.
 * @param {{status?: 'pending'|'resolved'}} [filter]
 * @returns {Promise<object[]>} same shape as submitComplaint's result
 * Real version: complaintService (step 3.10).
 */
export async function getAllComplaints(filter = {}) {
  if (USE_REAL.complaints) return complaintService.getAllComplaints(filter)
  if (USE_FAKE_DATA) {
    await wait()
    const rows = fake.complaints.filter((c) => !filter.status || c.status === filter.status)
    return clone(rows).sort((a, b) => b.createdAt - a.createdAt)
  }
  return notImplemented('getAllComplaints')
}

/**
 * Staff/admin: reply to a complaint and mark it resolved.
 * @param {string} complaintId
 * @param {string} response
 * @returns {Promise<object>} the updated complaint
 * Errors: 'not-found', 'invalid', 'not-allowed'.
 * Real version: complaintService (step 3.12).
 */
export async function resolveComplaint(complaintId, response) {
  if (USE_REAL.complaints) return complaintService.resolveComplaint(complaintId, response)
  if (USE_FAKE_DATA) {
    await wait()
    const complaint = fake.complaints.find((c) => c.complaintId === complaintId)
    if (!complaint) throw new ApiError('not-found', 'Complaint not found')
    if (!response?.trim()) throw new ApiError('invalid', 'Please write a reply')
    complaint.status = 'resolved'
    complaint.response = response.trim()
    complaint.resolvedBy = 'fake-staff'
    complaint.resolvedAt = new Date()
    return clone(complaint)
  }
  return notImplemented('resolveComplaint')
}

export async function updateComplaint(complaintId, input) {
  if (USE_REAL.complaints) return complaintService.updateComplaint(complaintId, input)
  if (USE_FAKE_DATA) {
    const complaint = fake.complaints.find((row) => row.complaintId === complaintId)
    if (!complaint) throw new ApiError('not-found', 'Complaint not found')
    if (input.status === COMPLAINT_STATUS.RESOLVED) {
      return resolveComplaint(complaintId, input.response)
    }
    Object.assign(complaint, {
      status: COMPLAINT_STATUS.PENDING,
      response: input.response.trim(),
      resolvedBy: null,
      resolvedAt: null,
    })
    return clone(complaint)
  }
  return notImplemented('updateComplaint')
}

// =====================================================================================
// ADMIN: reports and AI forecast
// =====================================================================================

/**
 * Admin: numbers for the dashboard header cards and charts.
 * @param {string} menuId
 * @returns {Promise<{menuId: string, totalTiffins: number, skipped: number, skipRate: number,
 *   perBlock: {block: string, count: number}[], perOption: {optionId: string, label: string, count: number}[]}>}
 *   skipRate is 0 to 1 (0.09 means 9 percent).
 * Real version: reportService (step 3.5).
 */
export async function getDailyReport(menuId) {
  if (USE_REAL.reports) return reportService.getDailyReport(menuId)
  if (USE_FAKE_DATA) {
    const summary = await getPackingSummary(menuId)
    const everyone = summary.total + summary.skipped
    return {
      menuId,
      totalTiffins: summary.total,
      skipped: summary.skipped,
      skipRate: everyone === 0 ? 0 : Math.round((summary.skipped / everyone) * 1000) / 1000,
      perBlock: summary.perBlock,
      perOption: summary.perOption,
    }
  }
  return notImplemented('getDailyReport')
}

/**
 * Admin: complaint counts for the dashboard and trend chart (last 7 days).
 * @returns {Promise<{total: number, pending: number, resolved: number,
 *   byCategory: {wrong_item: number, late_delivery: number, quality: number, other: number},
 *   trend: {date: string, count: number}[]}>}
 * Real version: reportService (step 3.5).
 */
export async function getComplaintStats() {
  if (USE_REAL.reports) return reportService.getComplaintStats()
  if (USE_FAKE_DATA) {
    await wait()
    const byCategory = { wrong_item: 0, late_delivery: 0, quality: 0, other: 0 }
    fake.complaints.forEach((c) => {
      byCategory[c.category] += 1
    })
    const trend = []
    for (let daysAgo = 6; daysAgo >= 0; daysAgo -= 1) {
      const day = pastDay(daysAgo).toDateString()
      trend.push({
        date: pastDay(daysAgo).toISOString().slice(0, 10),
        count: fake.complaints.filter((c) => c.createdAt.toDateString() === day).length,
      })
    }
    return {
      total: fake.complaints.length,
      pending: fake.complaints.filter((c) => c.status === 'pending').length,
      resolved: fake.complaints.filter((c) => c.status === 'resolved').length,
      byCategory,
      trend,
    }
  }
  return notImplemented('getComplaintStats')
}

/**
 * Admin: AI demand forecast for a day (predicted against actual number of students per option).
 * @param {string} menuId
 * @returns {Promise<{optionId: string, label: string, predictedCount: number | null, actualCount: number | null}[]>}
 *   predictedCount is null for a meal the model has never seen.
 *   actualCount is null until the packing list has been generated.
 * Errors: 'network' (ML service not running), 'invalid' (date the model cannot forecast).
 * Real version: calls the local ML service at http://localhost:8000 (step 4.2).
 */
export async function getForecast(menuId) {
  if (USE_REAL.forecast) return forecastService.getForecast(menuId)
  if (USE_FAKE_DATA) {
    await wait()
    if (!menuId) throw new ApiError('invalid', 'Missing menu')
    const predicted = [17, 19, 6]
    return fake.options.map((o, i) => ({
      optionId: o.optionId,
      label: o.label,
      predictedCount: predicted[i] ?? 0,
      actualCount: null,
    }))
  }
  return notImplemented('getForecast')
}