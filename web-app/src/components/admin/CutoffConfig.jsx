// Owner: TBD (lead to assign)
// Task: Admin cutoff-time setting
// Status: not started
// Owner: Harleen — Step 3.13

import { todayMenuId } from '../../utils/dateUtils.js'

export function cutoffInputValue(date) {
  if (!date || !Number.isFinite(+date)) return ''
  const time = [date.getHours(), date.getMinutes()].map((part) => String(part).padStart(2, '0')).join(':')
  return `${todayMenuId(date)}T${time}`
}

export default function CutoffConfig({ id, value, onChange }) {
  return (
    <div>
      <label htmlFor={id}>Selection cutoff</label>{' '}
      <input
        id={id}
        type="datetime-local"
        value={value}
        required
        onChange={(event) => onChange(event.target.value)}
      />
      <p style={{ marginTop: 6, color: '#475569' }}>Uses your device’s local time.</p>
    </div>
  )
}