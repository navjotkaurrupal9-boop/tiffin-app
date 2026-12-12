// Owner: Mohit
// "My complaints": the student's own complaints with the status and the staff reply.

import { useCallback, useEffect, useState } from 'react'
import Loader from '../common/Loader.jsx'
import { getMyComplaints } from '../../services/api.js'

const CATEGORY = { wrong_item: 'Wrong item', late_delivery: 'Late delivery', quality: 'Quality', other: 'Other' }

/** `refreshKey`: change it (for example after a new complaint) to load the list again. */
export default function MyComplaints({ refreshKey = 0 }) {
  const [state, setState] = useState({ rows: null, error: null })

  const load = useCallback(async () => {
    try {
      setState({ rows: await getMyComplaints(), error: null })
    } catch (error) {
      setState((old) => ({ ...old, error }))
    }
  }, [])

  useEffect(() => {
    load()
    const timer = setInterval(load, 20000) // staff replies show up without reloading
    return () => clearInterval(timer)
  }, [load, refreshKey])

  const { rows, error } = state

  return (
    <section style={{ marginTop: 32 }} aria-labelledby="my-complaints-title">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 id="my-complaints-title" style={{ margin: 0 }}>My complaints</h2>
        <button type="button" onClick={load} style={{ background: 'none', border: 0, color: '#0369a1', cursor: 'pointer' }}>
          Refresh
        </button>
      </div>
      {error && <p role="alert" style={{ color: '#b91c1c' }}>{error.message}</p>}
      {rows === null && !error && <Loader label="Loading your complaints…" />}
      {rows?.length === 0 && <p>You have not submitted any complaints.</p>}
      {rows?.map((c) => {
        const resolved = c.status === 'resolved'
        return (
          <article key={c.complaintId} style={{ border: '1px solid #e2e8f0', borderRadius: 10, padding: 14, marginTop: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
              <strong>{CATEGORY[c.category] ?? c.category} · {c.menuId}</strong>
              <span style={{
                padding: '2px 10px', borderRadius: 999, fontSize: 13,
                background: resolved ? '#dcfce7' : '#fef9c3', color: resolved ? '#166534' : '#854d0e',
              }}
              >
                {resolved ? 'Resolved' : 'Pending'}
              </span>
            </div>
            <p style={{ margin: '8px 0', whiteSpace: 'pre-wrap' }}>{c.description}</p>
            {c.response
              ? (
                <div style={{ background: '#f0f9ff', borderLeft: '4px solid #0284c7', padding: '8px 12px', borderRadius: 6 }}>
                  <small style={{ color: '#075985' }}>Reply from mess staff</small>
                  <p style={{ margin: '4px 0 0', whiteSpace: 'pre-wrap' }}>{c.response}</p>
                </div>
              )
              : <small style={{ color: '#64748b' }}>Waiting for a reply from mess staff.</small>}
          </article>
        )
      })}
    </section>
  )
}
