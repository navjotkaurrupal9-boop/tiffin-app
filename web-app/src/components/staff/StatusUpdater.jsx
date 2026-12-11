// Owner: Loveleen
// Step 3.3: One-tap control that moves a tiffin to its next delivery status.
//   Confirmed -> [Mark Packed] -> Packed -> [Out for Delivery] -> Out for delivery -> [Mark Delivered] -> Delivered
// It only shows the button for the NEXT step (the server allows one step at a time anyway).
// It does not talk to Firebase. The page passes onAdvance and does the saving through api.js.

import Button from '../common/Button.jsx'

const NEXT = {
  confirmed: { status: 'packed', label: 'Mark Packed' },
  packed: { status: 'out_for_delivery', label: 'Out for Delivery' },
  out_for_delivery: { status: 'delivered', label: 'Mark Delivered' },
}

/**
 * Props:
 *  status: 'confirmed' | 'packed' | 'out_for_delivery' | 'delivered'
 *  onAdvance: (newStatus) => void   called with the next status when the button is tapped
 *  loading: boolean                 this row is saving
 *  disabled: boolean                another row is saving
 */
export default function StatusUpdater({ status, onAdvance, loading = false, disabled = false }) {
  const next = NEXT[status]

  if (!next) {
    return (
      <span style={{ color: '#15803d', fontSize: 13, fontWeight: 600 }}>
        ✓ Delivered
      </span>
    )
  }

  return (
    <Button
      size="sm"
      variant={next.status === 'delivered' ? 'secondary' : 'primary'}
      loading={loading}
      disabled={disabled}
      onClick={() => onAdvance?.(next.status)}
    >
      {next.label}
    </Button>
  )
}
