// Owner: Harleen
// Step 3.5: The maths behind the reports. Pure functions: records in, numbers out.
// No Firebase here, so every number can be checked with plain sample data (see reportCalc.check.mjs).

import { todayMenuId, toDate } from './dateUtils.js'

export const COMPLAINT_CATEGORIES = ['wrong_item', 'late_delivery', 'quality', 'other']

const round3 = (n) => Math.round(n * 1000) / 1000

/**
 * Numbers for one day.
 * @param {{menuId: string, options: {optionId: string, label: string}[]}} menu
 * @param {{block: string, optionId: string}[]} tiffins   the day's tiffin records
 * @param {number} skipped                                 how many students skipped the day
 * @returns {{menuId, totalTiffins, skipped, skipRate, perBlock, perOption}}
 *   skipRate is 0 to 1 (0.222 = 22.2 percent): skipped / (tiffins + skipped).
 */
export function computeDailyReport(menu, tiffins, skipped) {
  const totalTiffins = tiffins.length
  const everyone = totalTiffins + skipped

  const perOption = (menu.options || []).map((o) => ({
    optionId: o.optionId,
    label: o.label,
    count: tiffins.filter((t) => t.optionId === o.optionId).length,
  }))

  const blocks = [...new Set(tiffins.map((t) => t.block))].sort()
  const perBlock = blocks.map((b) => ({ block: b, count: tiffins.filter((t) => t.block === b).length }))

  return {
    menuId: menu.menuId,
    totalTiffins,
    skipped,
    skipRate: everyone === 0 ? 0 : round3(skipped / everyone),
    perBlock,
    perOption,
  }
}

/**
 * Complaint numbers for the dashboard.
 * @param {{category: string, status: string, createdAt: Date|Timestamp}[]} complaints
 * @param {Date} [now]
 * @returns {{total, pending, resolved, byCategory, trend}}  trend = last 7 days, oldest first
 */
export function computeComplaintStats(complaints, now = new Date()) {
  const byCategory = Object.fromEntries(COMPLAINT_CATEGORIES.map((c) => [c, 0]))
  complaints.forEach((c) => {
    byCategory[COMPLAINT_CATEGORIES.includes(c.category) ? c.category : 'other'] += 1
  })

  const countPerDay = new Map()
  complaints.forEach((c) => {
    const d = toDate(c.createdAt)
    if (d) countPerDay.set(todayMenuId(d), (countPerDay.get(todayMenuId(d)) || 0) + 1)
  })

  const trend = []
  for (let daysAgo = 6; daysAgo >= 0; daysAgo -= 1) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysAgo)
    const date = todayMenuId(day)
    trend.push({ date, count: countPerDay.get(date) || 0 })
  }

  return {
    total: complaints.length,
    pending: complaints.filter((c) => c.status === 'pending').length,
    resolved: complaints.filter((c) => c.status === 'resolved').length,
    byCategory,
    trend,
  }
}
