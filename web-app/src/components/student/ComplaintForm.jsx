// Owner: Mohit
// Step 3.11: Complaint form: date/meal, category dropdown, description
// Status: done

import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Button from '../common/Button.jsx'
import MyComplaints from './MyComplaints.jsx'
import { COMPLAINT_CATEGORIES, getMenu, getMyTiffin, submitComplaint } from '../../services/api.js'
import { todayMenuId } from '../../utils/dateUtils.js'

const LABELS = {
  wrong_item: 'Wrong item', late_delivery: 'Late delivery', quality: 'Quality', other: 'Other',
}
const fields = { display: 'grid', gap: 14, border: 0, padding: 0, margin: 0 }
const field = { display: 'grid', gap: 5 }

export default function ComplaintForm() {
  const [menuId, setMenuId] = useState(todayMenuId)
  const [meal, setMeal] = useState('')
  const [category, setCategory] = useState('')
  const [description, setDescription] = useState('')
  const [result, setResult] = useState(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [listKey, setListKey] = useState(0)
  const inFlight = useRef(false)

  useEffect(() => {
    if (!menuId) return
    let active = true
    Promise.allSettled([getMenu(menuId), getMyTiffin(menuId)]).then(([menu, tiffin]) => {
      if (!active) return
      setResult({
        menuId,
        options: menu.value?.options ?? [],
        tiffin: tiffin.value ?? null,
        failed: menu.status === 'rejected' || tiffin.status === 'rejected',
      })
    })
    return () => { active = false }
  }, [menuId])

  const current = result?.menuId === menuId ? result : null
  const loadingMeals = Boolean(menuId) && current === null
  const tiffin = current?.tiffin
  const options = current?.options ?? []
  const selectedMeal = meal || (tiffin ? 'tiffin' : 'unspecified')

  async function submit(event) {
    event.preventDefault()
    if (inFlight.current || loadingMeals) return
    inFlight.current = true
    setSaving(true)
    setError('')
    setMessage('')
    try {
      const myMeal = selectedMeal === 'tiffin' ? tiffin : null
      const optionId = myMeal?.optionId
        ?? options.find((option) => option.optionId === selectedMeal)?.optionId
        ?? null
      await submitComplaint({
        menuId,
        category,
        description,
        tiffinId: myMeal?.tiffinId ?? null,
        optionId,
      })
      setDescription('')
      setCategory('')
      setMessage('Complaint submitted. Status: Pending.')
      setListKey((value) => value + 1)
    } catch (failure) {
      setError(failure.message)
    } finally {
      inFlight.current = false
      setSaving(false)
    }
  }

  return (
    <main style={{ maxWidth: 600, margin: '0 auto', padding: '24px 16px' }}>
      <p style={{ marginTop: 0 }}><Link to="/student">← Back to today’s menu</Link></p>
      <h1>Submit a complaint</h1>
      <form onSubmit={submit}>
        <fieldset disabled={saving} style={fields}>
          <label style={field}>
            Meal date
            <input type="date" required value={menuId} max={todayMenuId()} onChange={(event) => {
              setMenuId(event.target.value)
              setMeal('')
              setResult(null)
              setMessage('')
            }} />
          </label>
          <label style={field}>
            Meal
            <select aria-label="Meal" value={selectedMeal} disabled={loadingMeals} onChange={(event) => setMeal(event.target.value)}>
              <option value="unspecified">Meal not listed</option>
              {tiffin && <option value="tiffin">My tiffin · {tiffin.itemSummary}</option>}
              {options.map((option) => (
                <option key={option.optionId} value={option.optionId}>{option.label}</option>
              ))}
            </select>
          </label>
          {loadingMeals && <p role="status">Loading meals…</p>}
          {current?.failed && <p>Some meal details are unavailable. You can still submit.</p>}
          <label style={field}>
            Category
            <select aria-label="Category" required value={category} onChange={(event) => setCategory(event.target.value)}>
              <option value="">Choose a category</option>
              {COMPLAINT_CATEGORIES.map((value) => (
                <option key={value} value={value}>{LABELS[value]}</option>
              ))}
            </select>
          </label>
          <label style={field}>
            Description
            <textarea required rows={5} value={description} onChange={(event) => setDescription(event.target.value)} />
          </label>
          <div><Button type="submit" disabled={loadingMeals} loading={saving}>Submit complaint</Button></div>
        </fieldset>
      </form>
      {message && <p role="status">{message}</p>}
      {error && <p role="alert">{error}</p>}
      <MyComplaints refreshKey={listKey} />
    </main>
  )
}