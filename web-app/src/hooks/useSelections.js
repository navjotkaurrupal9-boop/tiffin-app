// Owner: Harleen
// Step 2.3: Read and save a student's choice through the shared API.

import { useEffect, useMemo, useRef, useState } from 'react'
import { getMySelection, skipToday, submitSelection } from '../services/api.js'

// Pass useMenu().menuId. submit() and skip() return the saved selection or null.
export function useSelections(menuId) {
  const menu = useMemo(() => ({ id: menuId }), [menuId])
  const request = useRef(null)
  const [result, setResult] = useState(null)
  const current = result?.menu === menu ? result : null
  const loading = Boolean(menuId) && current === null

  useEffect(() => {
    if (!menu.id) return

    const session = { menu, saving: false }
    request.current = session

    async function loadSelection() {
      try {
        const selection = await getMySelection(menu.id)
        if (request.current === session) {
          setResult({ menu, selection, error: null, submitting: false })
        }
      } catch (error) {
        if (request.current === session) {
          setResult({ menu, selection: null, error, submitting: false })
        }
      }
    }

    loadSelection()
    return () => {
      request.current = null
    }
  }, [menu])

  async function save(write) {
    const session = request.current
    if (!current || session?.menu !== menu || session.saving) return null

    session.saving = true
    setResult({ ...current, error: null, submitting: true })
    try {
      const selection = await write()
      if (request.current !== session) return null
      setResult({ menu, selection, error: null, submitting: false })
      return selection
    } catch (error) {
      if (request.current === session) {
        setResult({ ...current, error, submitting: false })
      }
      return null
    } finally {
      session.saving = false
    }
  }

  return {
    selection: current?.selection ?? null,
    loading,
    submitting: current?.submitting ?? false,
    error: current?.error ?? null,
    submit: (optionId) => save(() => submitSelection({ menuId, optionId })),
    skip: () => save(() => skipToday(menuId)),
  }
}
