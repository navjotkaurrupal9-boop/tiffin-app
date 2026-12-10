// Owner: Harleen
// Step 2.2: Cutoff display. Firestore rules enforce the submission deadline.

import { formatCountdown, timeLeft, toDate } from './dateUtils.js'

export function cutoffCheck(cutoffTime, now = new Date()) {
  const cutoff = toDate(cutoffTime)
  if (!cutoff || !Number.isFinite(cutoff.getTime())) {
    return { isCutoffPassed: false, countdown: null, countdownLabel: '' }
  }

  const countdown = timeLeft(cutoff, now)
  return {
    isCutoffPassed: countdown.passed,
    countdown,
    countdownLabel: formatCountdown(countdown),
  }
}