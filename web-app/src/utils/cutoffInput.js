// Owner: Harleen
// Step 3.13: Turn a Date into the text a <input type="datetime-local"> expects, e.g. 2026-12-12T11:00.

import { todayMenuId } from './dateUtils.js'

export function cutoffInputValue(date) {
  if (!date || !Number.isFinite(+date)) return ''
  const time = [date.getHours(), date.getMinutes()].map((part) => String(part).padStart(2, '0')).join(':')
  return `${todayMenuId(date)}T${time}`
}
