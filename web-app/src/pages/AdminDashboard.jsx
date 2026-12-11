// Owner: Navjot
// Step 4.1: Admin home page: reports, AI forecast, and links to the menu editor and complaints.
// The menu editor (/admin/menu) and complaints inbox (/admin/complaints) are their own pages (see App.jsx).

import { useState } from 'react'
import { Link } from 'react-router-dom'
import ForecastChart from '../components/admin/ForecastChart.jsx'
import ReportsDashboard from '../components/admin/ReportsDashboard.jsx'
import { todayMenuId } from '../utils/dateUtils.js'

const linkStyle = {
  padding: '8px 14px',
  borderRadius: 6,
  border: '1px solid #143694',
  color: '#143694',
  fontWeight: 600,
  fontSize: 14,
  textDecoration: 'none',
  background: '#fff',
}

function addDays(menuId, days) {
  const [y, m, d] = menuId.split('-').map(Number)
  return todayMenuId(new Date(y, m - 1, d + days))
}

export default function AdminDashboard() {
  const today = todayMenuId()
  const [menuId, setMenuId] = useState(today)

  return (
    <main style={{ maxWidth: 1000, margin: '0 auto', padding: '24px 16px', color: '#0f172a' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12, marginBottom: 16 }}>
        <h1 style={{ margin: 0, marginRight: 'auto' }}>Admin dashboard</h1>
        <Link to="/admin/menu" style={linkStyle}>Edit menu</Link>
        <Link to="/admin/complaints" style={linkStyle}>Complaints</Link>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10, marginBottom: 16 }}>
        <label>
          Day{' '}
          <input
            type="date"
            value={menuId}
            onChange={(event) => event.target.value && setMenuId(event.target.value)}
            style={{ padding: '6px 8px', borderRadius: 6, border: '1px solid #cbd5e1' }}
          />
        </label>
        <button type="button" style={linkStyle} onClick={() => setMenuId(today)}>Today</button>
        <button type="button" style={linkStyle} onClick={() => setMenuId(addDays(today, 1))}>Tomorrow</button>
      </div>

      <ReportsDashboard menuId={menuId} />
      <div style={{ marginTop: 16 }}>
        <ForecastChart menuId={menuId} />
      </div>
    </main>
  )
}
