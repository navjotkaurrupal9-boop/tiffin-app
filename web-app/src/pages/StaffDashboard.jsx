// Owner: Loveleen
// Step 2.8: Staff page that holds the packing list: summary cards, Generate list, the table.
// Step 3.3: Status buttons move a tiffin forward; one block can be sent out for delivery at once.
// Talks only to api.js (never to Firebase directly) and uses useMenu() for today's menu and cutoff.

import { useEffect, useState } from 'react'
import Button from '../components/common/Button.jsx'
import Loader from '../components/common/Loader.jsx'
import PackingList from '../components/staff/PackingList.jsx'
import { useMenu } from '../hooks/useMenu.js'
import {
  generatePackingList,
  getPackingList,
  getPackingSummary,
  markBlockOutForDelivery,
  updateTiffinStatus,
} from '../services/api.js'

const NAVY = '#143694'

function Card({ label, value }) {
  return (
    <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, padding: '12px 16px', minWidth: 120 }}>
      <div style={{ fontSize: 13, color: '#64748b' }}>{label}</div>
      <div style={{ fontSize: 24, fontWeight: 700, color: NAVY }}>{value}</div>
    </div>
  )
}

export default function StaffDashboard() {
  const { menu, menuId, loading: menuLoading, error: menuError, isCutoffPassed, countdownLabel } = useMenu()

  const [block, setBlock] = useState('all')
  const [revision, setRevision] = useState(0)
  const [result, setResult] = useState(null) // { key, rows, summary, error }
  const [generating, setGenerating] = useState(false)
  const [busyId, setBusyId] = useState(null)
  const [blockBusy, setBlockBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [actionError, setActionError] = useState('')

  const key = menuId ? `${menuId}|${block}|${revision}` : null

  useEffect(() => {
    if (!key) return
    let active = true
    async function load() {
      try {
        const [rows, summary] = await Promise.all([getPackingList(menuId, block), getPackingSummary(menuId)])
        if (active) setResult({ key, rows, summary, error: null })
      } catch (error) {
        if (active) setResult({ key, rows: [], summary: null, error })
      }
    }
    load()
    return () => {
      active = false
    }
  }, [key, menuId, block])

  const current = result?.key === key ? result : null
  const loadingList = Boolean(key) && current === null
  const refresh = () => setRevision((n) => n + 1)

  async function handleGenerate() {
    setGenerating(true)
    setMessage('')
    setActionError('')
    try {
      const { created, defaultsApplied } = await generatePackingList(menuId)
      setMessage(`List generated: ${created} new tiffins (${defaultsApplied} got the default meal).`)
      refresh()
    } catch (e) {
      setActionError(e.message || 'Could not generate the list.')
    } finally {
      setGenerating(false)
    }
  }

  async function handleAdvance(tiffinId, newStatus) {
    setBusyId(tiffinId)
    setMessage('')
    setActionError('')
    try {
      await updateTiffinStatus(tiffinId, newStatus)
      refresh()
    } catch (e) {
      setActionError(e.message || 'Could not update the tiffin.')
    } finally {
      setBusyId(null)
    }
  }

  async function handleBlockOut(blockName) {
    setBlockBusy(true)
    setMessage('')
    setActionError('')
    try {
      const { updated } = await markBlockOutForDelivery(menuId, blockName)
      setMessage(
        updated === 0
          ? `No packed tiffins in ${blockName} to send out.`
          : `${updated} ${updated === 1 ? 'tiffin' : 'tiffins'} in ${blockName} marked out for delivery.`,
      )
      refresh()
    } catch (e) {
      setActionError(e.message || 'Could not update the block.')
    } finally {
      setBlockBusy(false)
    }
  }

  const summary = current?.summary
  const blocks = summary ? summary.perBlock.map((b) => b.block) : []

  return (
    <main style={{ maxWidth: 960, margin: '0 auto', padding: '24px 16px', color: '#0f172a' }}>
      <h1 style={{ marginTop: 0 }}>Packing list</h1>

      {menuLoading && <Loader label="Loading today’s menu…" />}
      {menuError && <p role="alert">{menuError.message || 'Could not load today’s menu.'}</p>}
      {!menuLoading && !menuError && !menu && <p>Today’s menu hasn’t been published yet.</p>}

      {menu && (
        <>
          <p style={{ background: '#e0f2fe', padding: 12, borderRadius: 8 }}>
            {isCutoffPassed
              ? 'Selection is closed. You can generate the packing list.'
              : `Selection is still open (closes in ${countdownLabel || '—'}). The list can be generated after the cutoff.`}
          </p>

          {summary && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
              <Card label="Total tiffins" value={summary.total} />
              <Card label="Skipped" value={summary.skipped} />
              <Card label="Confirmed" value={summary.byStatus.confirmed} />
              <Card label="Packed" value={summary.byStatus.packed} />
              <Card label="Out for delivery" value={summary.byStatus.out_for_delivery} />
              <Card label="Delivered" value={summary.byStatus.delivered} />
            </div>
          )}

          {summary && summary.perOption.length > 0 && (
            <p style={{ fontSize: 14, color: '#334155' }}>
              {summary.perOption.map((o) => `${o.label}: ${o.count}`).join('  •  ')}
            </p>
          )}

          <div style={{ margin: '12px 0' }}>
            <Button onClick={handleGenerate} loading={generating} disabled={!isCutoffPassed || generating}>
              Generate list
            </Button>
          </div>

          {message && <p role="status" style={{ color: '#15803d' }}>{message}</p>}
          {actionError && <p role="alert" style={{ color: '#b91c1c' }}>{actionError}</p>}
          {current?.error && (
            <div>
              <p role="alert" style={{ color: '#b91c1c' }}>{current.error.message || 'Could not load the list.'}</p>
              <Button onClick={refresh}>Try again</Button>
            </div>
          )}

          {loadingList ? (
            <Loader label="Loading packing list…" />
          ) : (
            !current?.error && (
              <PackingList
                rows={current?.rows ?? []}
                blocks={blocks}
                block={block}
                onBlockChange={setBlock}
                onAdvance={handleAdvance}
                onBlockOut={handleBlockOut}
                busyId={busyId}
                blockBusy={blockBusy}
              />
            )
          )}
        </>
      )}
    </main>
  )
}
