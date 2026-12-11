// Owner: Harleen
// Step 3.13: Admin daily menu editor
// Status: done

import { useEffect, useRef, useState } from 'react'
import Button from '../common/Button.jsx'
import Loader from '../common/Loader.jsx'
import { getMenu, saveMenu } from '../../services/api.js'
import { todayMenuId } from '../../utils/dateUtils.js'
import CutoffConfig from './CutoffConfig.jsx'
import { cutoffInputValue } from '../../utils/cutoffInput.js'

const optionFields = [['label', 'Meal name'], ['baseItem', 'Base item'], ['sabjiItem', 'Sabji or side']]
const newOption = () => ({ optionId: crypto.randomUUID(), label: '', baseItem: '', sabjiItem: '' })

// Meal IDs must be readable ("roti-sabji-a"), because the demand forecast model knows meals by ID.
const slugify = (text) => text.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')

// Options that were already saved keep their ID. New options get an ID made from their name.
function withReadableIds(options, keepIds) {
  const used = new Set(options.filter((option) => keepIds.has(option.optionId)).map((option) => option.optionId))
  return options.map((option) => {
    if (keepIds.has(option.optionId)) return option
    const base = slugify(option.label) || 'meal'
    let id = base
    for (let n = 2; used.has(id); n += 1) id = `${base}-${n}`
    used.add(id)
    return { ...option, optionId: id }
  })
}

function MenuFields({ menuId, menu }) {
  const savedIds = useRef(new Set((menu?.options ?? []).map((option) => option.optionId)))
  const [options, setOptions] = useState(() => menu?.options.length ? menu.options : [newOption()])
  const [cutoff, setCutoff] = useState(() => cutoffInputValue(menu?.cutoffTime))
  const [savedCutoff, setSavedCutoff] = useState(menu?.cutoffTime ?? null)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const busy = useRef(false)
  const closed = savedCutoff !== null && savedCutoff <= new Date()

  function editOption(optionId, field, value) {
    setOptions((current) => current.map(
      (option) => option.optionId === optionId ? { ...option, [field]: value } : option,
    ))
  }

  async function save(event) {
    event.preventDefault()
    if (busy.current || closed) return
    busy.current = true
    setSaving(true)
    setNotice('')
    setError('')
    try {
      const toSave = withReadableIds(options, savedIds.current)
      const saved = await saveMenu({ menuId, options: toSave, cutoffTime: new Date(cutoff) })
      setOptions(saved.options)
      savedIds.current = new Set(saved.options.map((option) => option.optionId))
      setSavedCutoff(saved.cutoffTime)
      setNotice('Menu saved.')
    } catch (failure) {
      setError(failure.message)
    } finally {
      busy.current = false
      setSaving(false)
    }
  }

  return (
    <form onSubmit={save}>
      {closed && <p>This menu is closed. Choose the next meal date to set its cutoff.</p>}
      <fieldset disabled={saving || closed} style={{ padding: 0, margin: 0, border: 0 }}>
        <CutoffConfig id="selection-cutoff" value={cutoff} onChange={setCutoff} />
        <h2>Meal options</h2>
        {options.map((option, index) => (
          <fieldset key={option.optionId} style={{ border: '1px solid #cbd5e1', marginBottom: 12 }}>
            <legend>Option {index + 1}</legend>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'end', gap: 10 }}>
              {optionFields.map(([field, label]) => (
                <label key={field} style={{ display: 'grid', gap: 4 }}>
                  {label}
                  <input required value={option[field] ?? ''} onChange={(event) => {
                    editOption(option.optionId, field, event.target.value)
                  }} />
                </label>
              ))}
              <Button variant="secondary" disabled={options.length === 1} onClick={() => {
                setOptions((current) => current.filter((item) => item.optionId !== option.optionId))
              }}>Remove</Button>
            </div>
          </fieldset>
        ))}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          <Button variant="secondary" onClick={() => {
            const option = newOption()
            setOptions((current) => [...current, option])
          }}>Add option</Button>
          <Button type="submit" loading={saving} disabled={closed}>Save menu</Button>
        </div>
      </fieldset>
      {notice && <p role="status">{notice}</p>}
      {error && <p role="alert">{error}</p>}
    </form>
  )
}

function DatedMenu({ menuId }) {
  const [result, setResult] = useState(null)
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    let active = true
    getMenu(menuId).then(
      (menu) => { if (active) setResult({ revision, menu }) },
      (error) => { if (active) setResult({ revision, error }) },
    )
    return () => { active = false }
  }, [menuId, revision])

  if (result?.revision !== revision) return <Loader label="Loading menu…" />
  if (result.error) return (
    <div>
      <p role="alert">{result.error.message}</p>
      <Button onClick={() => setRevision((value) => value + 1)}>Try again</Button>
    </div>
  )
  return <MenuFields menuId={menuId} menu={result.menu} />
}

export default function MenuEditor() {
  const [date, setDate] = useState(todayMenuId)
  return (
    <main style={{ maxWidth: 820, margin: '0 auto', padding: '24px 16px' }}>
      <h1>Edit daily menu</h1>
      <label>
        Menu date{' '}
        <input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
      </label>
      <div style={{ marginTop: 16 }}>
        {date && <DatedMenu key={date} menuId={date} />}
      </div>
    </main>
  )
}