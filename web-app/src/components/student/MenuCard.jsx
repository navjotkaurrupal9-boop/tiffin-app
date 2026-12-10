// Owner: Mohit
// Step 2.4: An accessible radio card for one menu option.

export default function MenuCard({ name, option, checked, onChange }) {
  return (
    <label style={{
      display: 'flex',
      alignItems: 'center',
      gap: 12,
      padding: 16,
      border: `1px solid ${checked ? '#1a73e8' : '#cbd5e1'}`,
      borderRadius: 8,
      background: checked ? '#eff6ff' : '#fff',
    }}>
      <input
        type="radio"
        name={name}
        value={option.optionId}
        checked={checked}
        onChange={() => onChange(option.optionId)}
        style={{ accentColor: '#1a73e8' }}
      />
      <strong>{option.label}</strong>
    </label>
  )
}