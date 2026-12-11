// Owner: Mohit
// Step 3.4: Four-stage delivery tracker with the time of each stage.
//   Confirmed -> Packed -> Out for delivery -> Delivered
// It only shows what it is given. useSelections() (step 3.1) checks the status every 10 seconds
// and StudentHome passes the result in, so this component never talks to Firebase.

import { formatTime } from '../../utils/dateUtils.js'

const NAVY = '#143694'
const TEAL = '#0d9688'

const STAGES = [
  { status: 'confirmed', label: 'Confirmed', hint: 'Your meal is confirmed' },
  { status: 'packed', label: 'Packed', hint: 'Mess staff packed your tiffin' },
  { status: 'out_for_delivery', label: 'Out for delivery', hint: 'On its way to your block' },
  { status: 'delivered', label: 'Delivered', hint: 'Enjoy your meal' },
]

function timeOf(tiffin, status) {
  const value = status === 'confirmed' ? tiffin.confirmedAt : tiffin.statusTimes?.[toKey(status)]
  return value ? formatTime(value) : ''
}

function toKey(status) {
  return { packed: 'packedAt', out_for_delivery: 'outForDeliveryAt', delivered: 'deliveredAt' }[status]
}

/**
 * Props:
 *  tiffin: { itemSummary, block, roomNumber, status, confirmedAt, statusTimes } | null
 *  loading: boolean   first check not finished yet
 *  error: Error | null  last check failed (the next check still runs)
 */
export default function StatusTracker({ tiffin, loading = false, error = null }) {
  const box = { background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, padding: 16, marginTop: 20 }

  if (!tiffin) {
    return (
      <section aria-label="Delivery status" style={box}>
        <h2 style={{ margin: '0 0 6px', fontSize: 18 }}>Delivery status</h2>
        <p style={{ margin: 0, color: '#64748b' }}>
          {loading
            ? 'Checking your tiffin…'
            : 'Your tiffin will appear here after the mess staff prepare today’s list.'}
        </p>
        {error && <p role="alert" style={{ color: '#b91c1c', marginBottom: 0 }}>{error.message}</p>}
      </section>
    )
  }

  const current = Math.max(0, STAGES.findIndex((s) => s.status === tiffin.status))

  return (
    <section aria-label="Delivery status" style={box}>
      <h2 style={{ margin: '0 0 4px', fontSize: 18 }}>Delivery status</h2>
      <p style={{ margin: '0 0 16px', color: '#475569', fontSize: 14 }}>
        {tiffin.itemSummary}
        {tiffin.block ? ` • ${tiffin.block}` : ''}
        {tiffin.roomNumber ? `, Room ${tiffin.roomNumber}` : ''}
      </p>

      <ol style={{ listStyle: 'none', margin: 0, padding: 0 }}>
        {STAGES.map((stage, i) => {
          const done = i < current
          const active = i === current
          const reached = i <= current
          const time = reached ? timeOf(tiffin, stage.status) : ''
          const last = i === STAGES.length - 1
          return (
            <li
              key={stage.status}
              aria-current={active ? 'step' : undefined}
              style={{ display: 'flex', gap: 12, minHeight: last ? 0 : 56 }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <span
                  aria-hidden="true"
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: '50%',
                    flexShrink: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 13,
                    fontWeight: 700,
                    color: '#fff',
                    background: done ? TEAL : active ? NAVY : '#cbd5e1',
                  }}
                >
                  {done || (active && tiffin.status === 'delivered') ? '✓' : i + 1}
                </span>
                {!last && (
                  <span style={{ width: 2, flex: 1, background: i < current ? TEAL : '#e2e8f0' }} />
                )}
              </div>
              <div style={{ paddingBottom: 12 }}>
                <div style={{ fontWeight: active ? 700 : 500, color: reached ? '#0f172a' : '#94a3b8' }}>
                  {stage.label}
                  {active && tiffin.status !== 'delivered' && (
                    <span style={{ marginLeft: 8, fontSize: 12, color: NAVY, fontWeight: 600 }}>current</span>
                  )}
                </div>
                <div style={{ fontSize: 13, color: '#64748b' }}>
                  {time ? `${time} • ` : ''}
                  {stage.hint}
                </div>
              </div>
            </li>
          )
        })}
      </ol>
      {error && (
        <p role="alert" style={{ color: '#b91c1c', fontSize: 13, marginBottom: 0 }}>
          Could not refresh the status. Showing the last known one.
        </p>
      )}
    </section>
  )
}
