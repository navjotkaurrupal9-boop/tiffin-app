// Owner: Mohit
// Step 4.3: Bell with an unread badge and a list of notifications.

import { useState } from 'react'

const ICON = { reminder: '🍽️', cutoff_soon: '⏰', out_for_delivery: '🚚', complaint_response: '💬' }

function ago(date) {
  if (!date) return ''
  const minutes = Math.floor((Date.now() - date.getTime()) / 60000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} h ago`
  return date.toLocaleDateString()
}

/** @param {{notifications: ReturnType<typeof import('../../hooks/useNotifications.js').useNotifications>}} props */
export default function NotificationBell({ notifications }) {
  const [open, setOpen] = useState(false)
  const { items, unreadCount, markRead, markAllRead, error } = notifications

  return (
    <div style={{ position: 'relative' }}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label={`Notifications, ${unreadCount} unread`}
        style={{
          position: 'relative', background: '#fff', border: '1px solid #cbd5e1',
          borderRadius: 999, padding: '8px 12px', cursor: 'pointer', fontSize: 18,
        }}
      >
        🔔
        {unreadCount > 0 && (
          <span style={{
            position: 'absolute', top: -6, right: -6, minWidth: 20, height: 20, borderRadius: 10,
            background: '#dc2626', color: '#fff', fontSize: 12, lineHeight: '20px', textAlign: 'center',
          }}
          >
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div style={{
          position: 'absolute', right: 0, top: 48, zIndex: 20, width: 'min(340px, 90vw)',
          background: '#fff', border: '1px solid #cbd5e1', borderRadius: 12,
          boxShadow: '0 8px 24px rgba(15,23,42,.15)', maxHeight: 420, overflow: 'auto',
        }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 14px', borderBottom: '1px solid #e2e8f0' }}>
            <strong>Notifications</strong>
            {unreadCount > 0 && (
              <button type="button" onClick={markAllRead} style={{ background: 'none', border: 0, color: '#0369a1', cursor: 'pointer' }}>
                Mark all read
              </button>
            )}
          </div>
          {error && <p role="alert" style={{ color: '#b91c1c', padding: '0 14px' }}>{error.message}</p>}
          {items.length === 0 && <p style={{ padding: '0 14px', color: '#64748b' }}>No notifications yet.</p>}
          <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {items.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => markRead(item.id)}
                  style={{
                    display: 'flex', gap: 10, width: '100%', textAlign: 'left', border: 0,
                    borderBottom: '1px solid #f1f5f9', padding: '10px 14px', cursor: 'pointer',
                    background: item.read ? '#fff' : '#eff6ff',
                  }}
                >
                  <span aria-hidden="true">{ICON[item.type] ?? '🔔'}</span>
                  <span>
                    <span style={{ display: 'block', fontWeight: item.read ? 400 : 600 }}>{item.message}</span>
                    <small style={{ color: '#64748b' }}>{ago(item.createdAt)}</small>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
