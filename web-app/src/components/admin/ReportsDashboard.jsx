// Owner: Loveleen
// Step 3.6: Admin reports: skip rate, meal counts, block counts and complaint trends (Recharts).
// Data comes from api.js (getDailyReport and getComplaintStats, shapes from step 3.5), so it works
// with fake data and with real data without any change here.
// Needs:  npm install recharts

import { useEffect, useState } from 'react'
import {
  Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart,
  Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import Button from '../common/Button.jsx'
import Loader from '../common/Loader.jsx'
import { getComplaintStats, getDailyReport } from '../../services/api.js'
import { todayMenuId } from '../../utils/dateUtils.js'

const NAVY = '#143694'
const TEAL = '#0d9688'
const AMBER = '#d97706'
const CATEGORY_LABEL = {
  wrong_item: 'Wrong item',
  late_delivery: 'Late delivery',
  quality: 'Quality',
  other: 'Other',
}

const percent = (rate) => `${Math.round(rate * 1000) / 10}%`
const shortDate = (iso) => {
  const [, m, d] = iso.split('-')
  return `${Number(d)} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][Number(m) - 1]}`
}

function Card({ label, value }) {
  return (
    <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, padding: '12px 16px' }}>
      <div style={{ fontSize: 13, color: '#64748b' }}>{label}</div>
      <div style={{ fontSize: 26, fontWeight: 700, color: NAVY }}>{value}</div>
    </div>
  )
}

function ChartBox({ title, note, empty, children }) {
  return (
    <section
      aria-label={title}
      style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, padding: 16 }}
    >
      <h2 style={{ margin: '0 0 4px', fontSize: 16 }}>{title}</h2>
      {note && <p style={{ margin: '0 0 8px', fontSize: 13, color: '#64748b' }}>{note}</p>}
      <div style={{ height: 240 }}>
        {empty ? (
          <p style={{ color: '#94a3b8', paddingTop: 80, textAlign: 'center' }}>No data yet</p>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            {children}
          </ResponsiveContainer>
        )}
      </div>
    </section>
  )
}

/**
 * Props:
 *  menuId: string   day to report on (default: today)
 */
export default function ReportsDashboard({ menuId = todayMenuId() }) {
  const [revision, setRevision] = useState(0)
  const [result, setResult] = useState(null) // { key, report, stats, error }
  const key = `${menuId}|${revision}`

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const [report, stats] = await Promise.all([getDailyReport(menuId), getComplaintStats()])
        if (active) setResult({ key, report, stats, error: null })
      } catch (error) {
        if (active) setResult({ key, report: null, stats: null, error })
      }
    }
    load()
    return () => {
      active = false
    }
  }, [key, menuId])

  const current = result?.key === key ? result : null

  if (current === null) return <Loader label="Loading reports…" />
  if (current.error) {
    return (
      <div>
        <p role="alert" style={{ color: '#b91c1c' }}>{current.error.message || 'Could not load the reports.'}</p>
        <Button onClick={() => setRevision((n) => n + 1)}>Try again</Button>
      </div>
    )
  }

  const { report, stats } = current
  const skipData = [
    { name: 'Tiffins', value: report.totalTiffins, color: TEAL },
    { name: 'Skipped', value: report.skipped, color: AMBER },
  ]
  const categoryData = Object.entries(stats.byCategory).map(([key2, count]) => ({
    name: CATEGORY_LABEL[key2] || key2,
    count,
  }))
  const trendData = stats.trend.map((t) => ({ name: shortDate(t.date), count: t.count }))
  const optionData = report.perOption.map((o) => ({ name: o.label, count: o.count }))
  const blockData = report.perBlock.map((b) => ({ name: b.block, count: b.count }))

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12, marginBottom: 16 }}>
        <Card label="Total tiffins" value={report.totalTiffins} />
        <Card label="Skipped" value={report.skipped} />
        <Card label="Skip rate" value={percent(report.skipRate)} />
        <Card label="Complaints pending" value={stats.pending} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16 }}>
        <ChartBox
          title="Skip rate"
          note={`${percent(report.skipRate)} of students skipped today`}
          empty={report.totalTiffins + report.skipped === 0}
        >
          <PieChart>
            <Pie data={skipData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} label>
              {skipData.map((d) => (
                <Cell key={d.name} fill={d.color} />
              ))}
            </Pie>
            <Tooltip />
            <Legend />
          </PieChart>
        </ChartBox>

        <ChartBox title="Tiffins per meal" empty={optionData.length === 0}>
          <BarChart data={optionData} layout="vertical" margin={{ left: 20 }}>
            <CartesianGrid strokeDasharray="3 3" horizontal={false} />
            <XAxis type="number" allowDecimals={false} />
            <YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 12 }} />
            <Tooltip />
            <Bar dataKey="count" name="Tiffins" fill={NAVY} radius={[0, 4, 4, 0]} />
          </BarChart>
        </ChartBox>

        <ChartBox title="Tiffins per block" empty={blockData.length === 0}>
          <BarChart data={blockData}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="name" tick={{ fontSize: 12 }} />
            <YAxis allowDecimals={false} />
            <Tooltip />
            <Bar dataKey="count" name="Tiffins" fill={TEAL} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ChartBox>

        <ChartBox title="Complaints, last 7 days" empty={stats.total === 0}>
          <LineChart data={trendData}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="name" tick={{ fontSize: 11 }} interval={0} angle={-35} textAnchor="end" height={48} />
            <YAxis allowDecimals={false} />
            <Tooltip />
            <Line type="linear" dataKey="count" name="Complaints" stroke={AMBER} strokeWidth={2} dot />
          </LineChart>
        </ChartBox>

        <ChartBox title="Complaints by category" empty={stats.total === 0}>
          <BarChart data={categoryData}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="name" tick={{ fontSize: 11 }} interval={0} angle={-35} textAnchor="end" height={48} />
            <YAxis allowDecimals={false} />
            <Tooltip />
            <Bar dataKey="count" name="Complaints" fill={NAVY} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ChartBox>
      </div>
    </div>
  )
}