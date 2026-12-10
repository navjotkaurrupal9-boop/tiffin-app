// Owner: Mohit
// Step 2.4: Present the options and send Confirm or Skip Today to the page.

import { useId, useState } from 'react'
import Button from '../common/Button.jsx'
import MenuCard from './MenuCard.jsx'

export default function SelectionForm({
  options, selection, disabled, submitting, onConfirm, onSkip,
}) {
  const groupName = useId()
  const [draft, setDraft] = useState(null)
  const optionId = draft ?? selection?.optionId
  const hasOption = options.some((option) => option.optionId === optionId)
  const locked = disabled || submitting

  async function handleSkip() {
    if (!locked && await onSkip()) setDraft(null)
  }

  function handleSubmit(event) {
    event.preventDefault()
    if (!locked && hasOption) onConfirm(optionId)
  }

  return (
    <form onSubmit={handleSubmit} aria-busy={submitting}>
      <fieldset disabled={locked} style={{ border: 0, margin: 0, padding: 0 }}>
        <legend style={{ fontWeight: 700, marginBottom: 12 }}>Choose your meal</legend>
        <div style={{ display: 'grid', gap: 10 }}>
          {options.map((option) => (
            <MenuCard
              key={option.optionId}
              name={groupName}
              option={option}
              checked={option.optionId === optionId}
              onChange={setDraft}
            />
          ))}
        </div>
        {options.length === 0 && <p>No meal options are available today.</p>}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 16 }}>
          <Button type="submit" disabled={locked || !hasOption}>Confirm</Button>
          <Button variant="secondary" disabled={locked} onClick={handleSkip}>Skip Today</Button>
          {submitting && <span role="status">Saving…</span>}
        </div>
      </fieldset>
    </form>
  )
}