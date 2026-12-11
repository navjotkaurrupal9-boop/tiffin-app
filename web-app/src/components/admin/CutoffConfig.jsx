// Owner: Harleen
// Step 3.13: Cutoff date and time field for the menu editor.
// (cutoffInputValue lives in utils/cutoffInput.js so this file only exports a component.)

export default function CutoffConfig({ id, value, onChange }) {
  return (
    <div>
      <label htmlFor={id}>Selection cutoff</label>{' '}
      <input
        id={id}
        type="datetime-local"
        value={value}
        required
        onChange={(event) => onChange(event.target.value)}
      />
      <p style={{ marginTop: 6, color: '#475569' }}>Uses your device’s local time.</p>
    </div>
  )
}