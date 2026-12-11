// Owner: Navjot
// Step 4.1: Chart of the AI demand forecast: predicted against actual number of tiffins per meal.
// Data comes from api.js getForecast (real: local ML service, see step 4.2).

import { useEffect, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import Button from '../common/Button.jsx'
import Loader from '../common/Loader.jsx'
import { getForecast } from '../../services/api.js'

const NAVY = '#143694'
const TEAL = '#0d9688'

/**
 * Props:
 *  menuId: string   the day to forecast (YYYY-MM-DD)
 */
export default function ForecastChart({ menuId }) {
  const [revision, setRevision] = useState(0)
  const [result, setResult] = useState(null) // { key, rows, error }
  const key = `${menuId}|${revision}`

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const rows = await getForecast(menuId)
        if (active) setResult({ key, rows, error: null })
      } catch (error) {
        if (active) setResult({ key, rows: [], error })
      }
    }
    load()
    return () => {
      active = false
    }
  }, [key, menuId])

  const current = result?.key === key ? result : null
  const box = { background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, padding: 16 }

  if (current === null) {
    return (
      <section aria-label="Demand forecast" style={box}>
        <Loader label="Asking the forecast model…" />
      </section>
    )
  }

  if (current.error) {
    return (
      <section aria-label="Demand forecast" style={box}>
        <h2 style={{ margin: '0 0 8px', fontSize: 16 }}>AI demand forecast</h2>
        <p role="alert" style={{ color: '#b91c1c' }}>{current.error.message}</p>
        <Button onClick={() => setRevision((n) => n + 1)}>Try again</Button>
      </section>
    )
  }

  const data = current.rows.map((r) => ({
    name: r.label,
    Predicted: r.predictedCount,
    Actual: r.actualCount,
  }))
  const hasActual = current.rows.some((r) => r.actualCount !== null)

  return (
    <section aria-label="Demand forecast" style={box}>
      <h2 style={{ margin: '0 0 4px', fontSize: 16 }}>AI demand forecast</h2>
      <p style={{ margin: '0 0 8px', fontSize: 13, color: '#64748b' }}>
        Predicted tiffins per meal for {menuId}.{' '}
        {hasActual
          ? 'Actual counts come from the generated packing list.'
          : 'Actual counts appear after staff generate the packing list.'}
      </p>
      <div style={{ height: 280 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="name" tick={{ fontSize: 12 }} interval={0} />
            <YAxis allowDecimals={false} />
            <Tooltip />
            <Legend />
            <Bar dataKey="Predicted" fill={NAVY} radius={[4, 4, 0, 0]} />
            <Bar dataKey="Actual" fill={TEAL} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  )
}
