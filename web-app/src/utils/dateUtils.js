// Owner: Navjot
// Task: Date helpers shared by every screen: menu ID, countdown to the cutoff, display formats
// Status: done (step 1.2)
//
// Everything here works with plain JS Date objects. Firestore Timestamps are converted with toDate().

const pad = (n) => String(n).padStart(2, '0')
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

/** Menu / selection ID for a day: the local date as YYYY-MM-DD, e.g. '2026-12-10'. */
export function todayMenuId(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** Turn a Firestore Timestamp, a Date, a number or null into a JS Date (or null). */
export function toDate(value) {
  if (!value) return null
  if (value instanceof Date) return value
  if (typeof value.toDate === 'function') return value.toDate()
  return new Date(value)
}

/**
 * Time left until the cutoff.
 * @returns {{passed: boolean, totalMs: number, hours: number, minutes: number, seconds: number}}
 * passed is true when the cutoff time has been reached (same moment the Firestore rule refuses writes).
 */
export function timeLeft(cutoff, now = new Date()) {
  const totalMs = Math.max(0, toDate(cutoff).getTime() - now.getTime())
  const totalSeconds = Math.floor(totalMs / 1000)
  return {
    passed: totalMs === 0,
    totalMs,
    hours: Math.floor(totalSeconds / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
  }
}

/** '01 h 24 min' when an hour or more is left, '05 min 12 s' under an hour, 'Closed' after the cutoff. */
export function formatCountdown(left) {
  if (left.passed) return 'Closed'
  if (left.hours > 0) return `${pad(left.hours)} h ${pad(left.minutes)} min`
  return `${pad(left.minutes)} min ${pad(left.seconds)} s`
}

/** '08:10 AM' */
export function formatTime(value) {
  const d = toDate(value)
  if (!d) return ''
  const hours12 = d.getHours() % 12 === 0 ? 12 : d.getHours() % 12
  return `${pad(hours12)}:${pad(d.getMinutes())} ${d.getHours() < 12 ? 'AM' : 'PM'}`
}

/** 'Sun, 6 Dec' */
export function formatDate(value) {
  const d = toDate(value)
  if (!d) return ''
  return `${WEEKDAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]}`
}
