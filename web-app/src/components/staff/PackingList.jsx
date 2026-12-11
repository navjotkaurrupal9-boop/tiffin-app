// Owner: Loveleen
// Step 2.7: Packing-list table with a block filter, a tiffin count and a status button per row.
// Step 3.3: The button per row is now <StatusUpdater> (Packed / Out for Delivery / Delivered), and
//           when one block is selected a "Mark all as out for delivery" button appears.
// This component only SHOWS data. The page (StaffDashboard) loads it through api.js and
// passes it in, so the same component works with fake data now and real data later.

import Button from '../common/Button.jsx'
import StatusUpdater from './StatusUpdater.jsx'

const NAVY = '#143694'

const STATUS_LABEL = {
  confirmed: 'Confirmed',
  packed: 'Packed',
  out_for_delivery: 'Out for delivery',
  delivered: 'Delivered',
}

const STATUS_COLOR = {
  confirmed: { bg: '#e2e8f0', fg: '#334155' },
  packed: { bg: '#ccfbf1', fg: '#0f766e' },
  out_for_delivery: { bg: '#fef3c7', fg: '#b45309' },
  delivered: { bg: '#dcfce7', fg: '#15803d' },
}

const th = { textAlign: 'left', padding: '10px 12px', fontSize: 13, color: '#475569', borderBottom: '2px solid #e2e8f0' }
const td = { padding: '10px 12px', fontSize: 14, borderBottom: '1px solid #e2e8f0' }

/**
 * Props:
 *  rows: array of tiffin rows (shape of api.js getPackingList)
 *  blocks: string[]               block names for the filter, e.g. ['Block 30', 'Block 31']
 *  block: string                  selected block, 'all' for every block
 *  onBlockChange: (block) => void
 *  onAdvance: (tiffinId, newStatus) => void   a row's button was tapped
 *  onBlockOut: (block) => void                "Mark all as out for delivery" was tapped
 *  busyId: string | null          tiffin whose button is working right now
 *  blockBusy: boolean             the block button is working
 */
export default function PackingList({
  rows = [],
  blocks = [],
  block = 'all',
  onBlockChange,
  onAdvance,
  onBlockOut,
  busyId = null,
  blockBusy = false,
}) {
  const packedInView = rows.filter((r) => r.status === 'packed').length
  const working = busyId !== null || blockBusy
  return (
    <section aria-label="Packing list">
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12, marginBottom: 12 }}>
        <label htmlFor="block-filter" style={{ fontWeight: 600, fontSize: 14 }}>
          Block
        </label>
        <select
          id="block-filter"
          value={block}
          onChange={(e) => onBlockChange?.(e.target.value)}
          style={{ padding: '6px 10px', borderRadius: 6, border: '1px solid #cbd5e1', fontSize: 14 }}
        >
          <option value="all">All blocks</option>
          {blocks.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
        {block !== 'all' && (
          <Button
            size="sm"
            variant="secondary"
            loading={blockBusy}
            disabled={working || packedInView === 0}
            onClick={() => onBlockOut?.(block)}
          >
            Mark all as out for delivery ({packedInView})
          </Button>
        )}
        <strong style={{ marginLeft: 'auto', color: NAVY }} role="status">
          {rows.length} {rows.length === 1 ? 'tiffin' : 'tiffins'}
        </strong>
      </div>

      {rows.length === 0 ? (
        <p style={{ color: '#64748b' }}>No tiffins to show. Press “Generate list” after the cutoff.</p>
      ) : (
        <div style={{ overflowX: 'auto', background: '#fff', borderRadius: 8, border: '1px solid #e2e8f0' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 640 }}>
            <thead>
              <tr>
                <th style={th}>Roll no.</th>
                <th style={th}>Name</th>
                <th style={th}>Block</th>
                <th style={th}>Room</th>
                <th style={th}>Meal</th>
                <th style={th}>Status</th>
                <th style={th}>Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const color = STATUS_COLOR[r.status] || STATUS_COLOR.confirmed
                return (
                  <tr key={r.tiffinId}>
                    <td style={td}>{r.rollNumber}</td>
                    <td style={td}>{r.studentName}</td>
                    <td style={td}>{r.block}</td>
                    <td style={td}>{r.roomNumber}</td>
                    <td style={td}>{r.itemSummary}</td>
                    <td style={td}>
                      <span
                        style={{
                          background: color.bg,
                          color: color.fg,
                          padding: '2px 8px',
                          borderRadius: 999,
                          fontSize: 12,
                          fontWeight: 600,
                        }}
                      >
                        {STATUS_LABEL[r.status] || r.status}
                      </span>
                    </td>
                    <td style={td}>
                      <StatusUpdater
                        status={r.status}
                        loading={busyId === r.tiffinId}
                        disabled={working}
                        onAdvance={(next) => onAdvance?.(r.tiffinId, next)}
                      />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
