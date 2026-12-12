// Owner: Mohit (checked by Navjot)
// Step 4.3: Alerts the student's own app works out by itself (nothing is stored in Firestore).
// Staff create the stored ones (out for delivery, complaint reply). A student cannot create
// notifications (firestore.rules), so reminders are calculated here instead.

import { toDate } from './dateUtils.js'

export const CUTOFF_SOON_MINUTES = 30

const pad = (n) => String(n).padStart(2, '0')

/**
 * @param {{menu: {cutoffTime: Date}|null, selection: object|null, ready: boolean, now?: Date}} input
 *   ready = false while the menu or the student's choice is still loading (then we show nothing).
 * @returns {{id: string, type: 'reminder'|'cutoff_soon', message: string, read: boolean, createdAt: Date}[]}
 */
export function deriveAlerts({ menu, selection, ready, now = new Date() }) {
  if (!ready || !menu?.cutoffTime || selection) return []
  const cutoff = toDate(menu.cutoffTime)
  if (!cutoff || Number.isNaN(cutoff.getTime())) return []

  const msLeft = cutoff.getTime() - now.getTime()
  if (msLeft <= 0) return []

  const minutesLeft = Math.ceil(msLeft / 60000)
  if (minutesLeft <= CUTOFF_SOON_MINUTES) {
    return [{
      id: 'live-cutoff-soon',
      type: 'cutoff_soon',
      message: `Hurry! Meal selection closes in ${minutesLeft} min and you have not chosen yet.`,
      read: false,
      createdAt: now,
    }]
  }
  return [{
    id: 'live-reminder',
    type: 'reminder',
    message: `You have not chosen today’s meal yet. Selection closes at ${pad(cutoff.getHours())}:${pad(cutoff.getMinutes())}.`,
    read: false,
    createdAt: now,
  }]
}
