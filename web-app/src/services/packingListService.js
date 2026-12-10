// Owner: Navjot
// Task: Real packing-list service: generate the tiffin records, read the list, count the summary (step 2.6)
// Status: done (step 2.6). Plugged into api.js in step 2.9. Screens never import this file,
//         they call generatePackingList / getPackingList / getPackingSummary from api.js.
//
// HOW "GENERATE LIST" WORKS (staff press it after the cutoff):
//   1. every student who chose a meal           -> a tiffin with that meal
//   2. every student who skipped                -> no tiffin (counted as skipped)
//   3. every student who did nothing            -> a tiffin with the DEFAULT meal (decision 0.5a)
// The default meal is settings/app.defaultOptionId if it is on today's menu,
// otherwise the first option of the menu.
// Pressing the button twice is safe: tiffins that already exist are left alone, so their
// delivery status is never reset (firestore.rules only let staff change status fields).

import {
  collection, doc, getDoc, getDocs, query, where, writeBatch, serverTimestamp,
} from 'firebase/firestore'
import { auth, db } from './firebase.js'
import { ApiError } from './api.js'
import { toDate } from '../utils/dateUtils.js'

const STATUSES = ['confirmed', 'packed', 'out_for_delivery', 'delivered']

function toApiError(e) {
  if (e instanceof ApiError) return e
  if (e?.code === 'permission-denied') return new ApiError('not-allowed', 'Only mess staff can do this')
  if (e?.code === 'unavailable') return new ApiError('network', 'Could not reach the server. Check your internet.')
  return new ApiError('unknown', e?.message || 'Something went wrong')
}

async function requireStaff() {
  const user = auth.currentUser
  if (!user) throw new ApiError('not-allowed', 'Please sign in first')
  const snap = await getDoc(doc(db, 'users', user.uid))
  const role = snap.exists() ? snap.data().role : null
  if (role !== 'staff' && role !== 'admin') {
    throw new ApiError('not-allowed', 'Only mess staff can do this')
  }
  return user.uid
}

async function loadMenu(menuId) {
  if (!menuId) throw new ApiError('invalid', 'Missing menu')
  const snap = await getDoc(doc(db, 'menus', menuId))
  if (!snap.exists()) throw new ApiError('not-found', 'There is no menu for this day')
  const menu = snap.data()
  return { ...menu, menuId, options: menu.options || [], cutoffTime: toDate(menu.cutoffTime) }
}

function rowFromDoc(d) {
  const t = d.data()
  const times = t.statusTimes || {}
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
    statusTimes: Object.fromEntries(Object.entries(times).map(([k, v]) => [k, toDate(v)])),
  }
}

async function loadTiffins(menuId) {
  const snap = await getDocs(query(collection(db, 'tiffins'), where('menuId', '==', menuId)))
  return snap.docs
}

/** Staff: create the tiffin records after the cutoff. */
export async function generatePackingList(menuId) {
  try {
    await requireStaff()
    const menu = await loadMenu(menuId)
    if (!menu.cutoffTime || menu.cutoffTime > new Date()) {
      throw new ApiError('invalid', 'The cutoff has not passed yet, so the list cannot be generated')
    }
    if (menu.options.length === 0) throw new ApiError('invalid', 'This menu has no options')

    const [settingsSnap, studentsSnap, selectionsSnap, existing] = await Promise.all([
      getDoc(doc(db, 'settings', 'app')),
      getDocs(query(collection(db, 'users'), where('role', '==', 'student'))),
      getDocs(query(collection(db, 'selections'), where('menuId', '==', menuId))),
      loadTiffins(menuId),
    ])

    const labelOf = new Map(menu.options.map((o) => [o.optionId, o.label]))
    const wanted = settingsSnap.exists() ? settingsSnap.data().defaultOptionId : null
    const defaultOptionId = labelOf.has(wanted) ? wanted : menu.options[0].optionId

    const selectionByStudent = new Map(selectionsSnap.docs.map((d) => [d.data().studentId, d.data()]))
    const alreadyThere = new Set(existing.map((d) => d.id))

    const toCreate = []
    let defaultsApplied = 0
    for (const s of studentsSnap.docs) {
      const tiffinId = `${menuId}_${s.id}`
      if (alreadyThere.has(tiffinId)) continue
      const p = s.data()
      const sel = selectionByStudent.get(s.id)
      if (sel?.skip === true) continue

      const chosenOk = sel && labelOf.has(sel.optionId)
      const optionId = chosenOk ? sel.optionId : defaultOptionId
      if (!chosenOk) defaultsApplied += 1

      toCreate.push([tiffinId, {
        studentId: s.id,
        menuId,
        rollNumber: p.rollNumber,
        studentName: p.name,
        block: p.block,
        roomNumber: p.roomNumber,
        optionId,
        itemSummary: labelOf.get(optionId),
        status: 'confirmed',
        statusTimes: {},
        defaultApplied: !chosenOk,
        confirmedAt: chosenOk && sel.submittedAt ? sel.submittedAt : serverTimestamp(),
        createdAt: serverTimestamp(),
      }])
    }

    // a batch holds at most 500 writes
    for (let i = 0; i < toCreate.length; i += 400) {
      const batch = writeBatch(db)
      toCreate.slice(i, i + 400).forEach(([id, data]) => batch.set(doc(db, 'tiffins', id), data))
      await batch.commit()
    }
    return { created: toCreate.length, defaultsApplied }
  } catch (e) {
    throw toApiError(e)
  }
}

/** Staff: the packing list, optionally for one block, sorted by roll number. */
export async function getPackingList(menuId, block) {
  try {
    await requireStaff()
    const rows = (await loadTiffins(menuId)).map(rowFromDoc)
    return rows
      .filter((r) => !block || block === 'all' || r.block === block)
      .sort((a, b) => String(a.rollNumber).localeCompare(String(b.rollNumber)))
  } catch (e) {
    throw toApiError(e)
  }
}

/** Staff: numbers for the header cards. */
export async function getPackingSummary(menuId) {
  try {
    await requireStaff()
    const [menu, tiffinDocs, skippedSnap] = await Promise.all([
      loadMenu(menuId),
      loadTiffins(menuId),
      getDocs(query(collection(db, 'selections'), where('menuId', '==', menuId), where('skip', '==', true))),
    ])
    const rows = tiffinDocs.map(rowFromDoc)

    const byStatus = Object.fromEntries(STATUSES.map((s) => [s, 0]))
    rows.forEach((r) => {
      if (r.status in byStatus) byStatus[r.status] += 1
    })
    const perOption = menu.options.map((o) => ({
      optionId: o.optionId,
      label: o.label,
      count: rows.filter((r) => r.optionId === o.optionId).length,
    }))
    const blocks = [...new Set(rows.map((r) => r.block))].sort()
    const perBlock = blocks.map((b) => ({ block: b, count: rows.filter((r) => r.block === b).length }))

    return { total: rows.length, skipped: skippedSnap.size, byStatus, perOption, perBlock }
  } catch (e) {
    throw toApiError(e)
  }
}