// Owner: Mohit
// Step 4.3: Live in-app notifications for the student.
//   stored  = from Firestore, live (out for delivery, complaint reply)
//   alerts  = worked out here (meal reminder, cutoff closing soon)
//
// const n = useNotifications({ menu, selection: choices.selection, ready: !loading && !choices.loading })
// n.items, n.unreadCount, n.markRead(id), n.markAllRead(), n.loading, n.error

import { useCallback, useEffect, useMemo, useState } from 'react'
import { markNotificationRead, subscribeMyNotifications } from '../services/notificationService.js'
import { deriveAlerts } from '../utils/notificationRules.js'

export function useNotifications({ menu = null, selection = null, ready = false } = {}) {
  const [state, setState] = useState({ stored: [], loading: true, error: null })
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const stop = subscribeMyNotifications(
      (stored) => setState({ stored, loading: false, error: null }),
      (error) => setState((old) => ({ ...old, loading: false, error })),
    )
    return stop
  }, [])

  // keeps "closes in N min" fresh
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000)
    return () => clearInterval(timer)
  }, [])

  const alerts = useMemo(
    () => deriveAlerts({ menu, selection, ready, now }),
    [menu, selection, ready, now],
  )
  const items = useMemo(() => [...alerts, ...state.stored], [alerts, state.stored])
  const unreadCount = items.filter((item) => !item.read).length

  const markRead = useCallback(async (id) => {
    if (id.startsWith('live-')) return // calculated alerts disappear by themselves
    try {
      await markNotificationRead(id)
    } catch (error) {
      setState((old) => ({ ...old, error }))
    }
  }, [])

  const markAllRead = useCallback(async () => {
    await Promise.all(state.stored.filter((item) => !item.read).map((item) => markRead(item.id)))
  }, [state.stored, markRead])

  return { items, unreadCount, markRead, markAllRead, loading: state.loading, error: state.error }
}
