// Owner: Navjot
// Daily menu reads and admin menu publishing for step 3.13.

import { doc, getDoc, runTransaction } from 'firebase/firestore'
import { auth, db } from './firebase.js'
import { ApiError } from './api.js'
import { toDate, todayMenuId } from '../utils/dateUtils.js'

function menuDateIsValid(menuId) {
  if (typeof menuId !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(menuId)) return false
  const day = new Date(menuId)
  return Number.isFinite(+day) && day.toISOString().slice(0, 10) === menuId
}

function apiError(error) {
  if (error instanceof ApiError) return error
  if (error?.code === 'unavailable') {
    return new ApiError('network', 'Could not reach Firestore. Please try again.')
  }
  if (error?.code === 'permission-denied') {
    return new ApiError('not-allowed', 'You do not have permission for this menu action')
  }
  return new ApiError('unknown', error?.message || 'Could not read or save the menu')
}

export function getTodayMenu() {
  return getMenu(todayMenuId())
}

export async function getMenu(menuId) {
  try {
    if (!menuDateIsValid(menuId)) throw new ApiError('invalid', 'Choose a valid menu date')
    const snap = await getDoc(doc(db, 'menus', menuId))
    if (!snap.exists()) return null
    const menu = snap.data()
    return {
      menuId,
      date: menuId,
      cutoffTime: toDate(menu.cutoffTime),
      options: Array.isArray(menu.options) ? menu.options : [],
    }
  } catch (error) {
    throw apiError(error)
  }
}

export async function saveMenu({ menuId, cutoffTime, options }) {
  try {
    const uid = auth.currentUser?.uid
    if (!uid) throw new ApiError('not-allowed', 'Please sign in first')
    if (!menuDateIsValid(menuId) || !(cutoffTime instanceof Date)
      || !Number.isFinite(+cutoffTime) || cutoffTime <= new Date()) {
      throw new ApiError('invalid', 'Choose a valid menu date and a future cutoff time')
    }
    if (!Array.isArray(options) || options.length === 0) {
      throw new ApiError('invalid', 'Add at least one meal option')
    }

    const fields = ['optionId', 'label', 'baseItem', 'sabjiItem']
    const cleanOptions = options.map((option) => Object.fromEntries(
      fields.map((field) => [field, typeof option?.[field] === 'string' ? option[field].trim() : '']),
    ))
    if (cleanOptions.some((option) => fields.some((field) => !option[field]))
      || new Set(cleanOptions.map((option) => option.optionId)).size !== cleanOptions.length) {
      throw new ApiError('invalid', 'Fill in every meal field and use distinct option IDs')
    }

    const ref = doc(db, 'menus', menuId)
    await runTransaction(db, async (transaction) => {
      const original = (await transaction.get(ref)).data()
      const previousCutoff = toDate(original?.cutoffTime)
      if (previousCutoff && previousCutoff <= new Date()) {
        throw new ApiError('cutoff-passed', 'This menu is closed. Choose the next meal date.')
      }
      transaction.set(ref, {
        date: menuId,
        options: cleanOptions,
        cutoffTime,
        createdBy: original?.createdBy ?? uid,
      }, { merge: true })
    })
    return { menuId, date: menuId, cutoffTime, options: cleanOptions }
  } catch (error) {
    throw apiError(error)
  }
}