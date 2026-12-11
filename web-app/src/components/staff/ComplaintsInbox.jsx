// Owner: Loveleen
// Task: Staff complaints inbox: view, respond, resolve
// Status: not started
// Owner: Loveleen — Step 3.12

import { useEffect, useRef, useState } from 'react'
import Button from '../common/Button.jsx'
import Loader from '../common/Loader.jsx'
import { getAllComplaints, updateComplaint } from '../../services/api.js'

const title = (value) => ({
  wrong_item: 'Wrong item', late_delivery: 'Late delivery', quality: 'Quality',
  other: 'Other', pending: 'Pending', resolved: 'Resolved',
})[value] ?? value

function ComplaintCard({ complaint, onSaved }) {
  const [response, setResponse] = useState(complaint.response ?? '')
  const [status, setStatus] = useState(complaint.status)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const inFlight = useRef(false)

  async function save(event) {
    event.preventDefault()
    if (inFlight.current) return
    inFlight.current = true
    setSaving(true)
    setError('')
    try {
      await updateComplaint(complaint.complaintId, { response, status })
      onSaved()
    } catch (failure) {
      setError(failure.message)
    } finally {
      inFlight.current = false
      setSaving(false)
    }
  }

  return (
    <article style={{ background: '#fff', border: '1px solid #cbd5e1', borderRadius: 8, padding: 16 }}>
      <h2 style={{ marginTop: 0 }}>{title(complaint.category)} · {complaint.menuId}</h2>
      <p>Status: <strong>{title(complaint.status)}</strong></p>
      <p>Student ID: {complaint.studentId}</p>
      {(complaint.optionId || complaint.tiffinId) && (
        <p>Meal reference: {complaint.optionId || complaint.tiffinId}</p>
      )}
      <p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{complaint.description}</p>
      <p>
        {complaint.aiCategory
          ? `AI category: ${title(complaint.aiCategory)} · Urgency: ${complaint.urgencyScore ?? 'Unavailable'}`
          : 'AI score unavailable'}
      </p>
      <form onSubmit={save}>
        <fieldset disabled={saving} style={{ border: 0, margin: 0, padding: 0, display: 'grid', gap: 10 }}>
          <label>
            Response
            <textarea
              aria-label="Response"
              style={{ display: 'block', width: '100%', boxSizing: 'border-box' }}
              rows={3}
              value={response}
              required={status === 'resolved'}
              onChange={(event) => setResponse(event.target.value)}
            />
          </label>
          <label>
            Set status{' '}
            <select aria-label="Set status" value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="pending">Pending</option>
              <option value="resolved">Resolved</option>
            </select>
          </label>
          <div><Button type="submit" loading={saving}>Save response</Button></div>
        </fieldset>
      </form>
      {error && <p role="alert">{error}</p>}
    </article>
  )
}

function ComplaintResults({ filter, revision, onSaved }) {
  const [result, setResult] = useState(null)
  useEffect(() => {
    let active = true
    getAllComplaints(filter === 'all' ? {} : { status: filter }).then(
      (rows) => { if (active) setResult({ revision, rows }) },
      (error) => { if (active) setResult({ revision, error }) },
    )
    return () => { active = false }
  }, [filter, revision])

  if (result?.revision !== revision) return <Loader label="Loading complaints…" />
  if (result.error) return <p role="alert">{result.error.message}</p>
  if (!result.rows.length) return <p>No complaints match this filter.</p>
  return (
    <div style={{ display: 'grid', gap: 14 }}>
      {result.rows.map((complaint) => (
        <ComplaintCard key={complaint.complaintId} complaint={complaint} onSaved={onSaved} />
      ))}
    </div>
  )
}

export default function ComplaintsInbox() {
  const [filter, setFilter] = useState('pending')
  const [revision, setRevision] = useState(0)
  const [notice, setNotice] = useState('')
  function refresh() { setRevision((value) => value + 1) }

  return (
    <main style={{ maxWidth: 760, margin: '0 auto', padding: '24px 16px' }}>
      <h1>Complaints inbox</h1>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12, marginBottom: 16 }}>
        <label>
          Filter by status{' '}
          <select aria-label="Filter by status" value={filter} onChange={(event) => { setNotice(''); setFilter(event.target.value) }}>
            <option value="pending">Pending</option>
            <option value="resolved">Resolved</option>
            <option value="all">All</option>
          </select>
        </label>
        <Button variant="secondary" onClick={refresh}>Refresh</Button>
      </div>
      {notice && <p role="status">{notice}</p>}
      <ComplaintResults
        key={filter}
        filter={filter}
        revision={revision}
        onSaved={() => { setNotice('Complaint updated.'); refresh() }}
      />
    </main>
  )
}