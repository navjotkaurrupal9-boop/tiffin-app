// Owner: Harleen
// Step 2.3: Read and save a student's choice through the shared API.
// Step 3.1: Also follow the student's tiffin: status Confirmed -> Packed -> Out for delivery -> Delivered,
//           with the time of each step. It checks again every 10 seconds until the tiffin is delivered.

import { useEffect, useMemo, useRef, useState } from 'react'
import { getMySelection, getMyTiffin, skipToday, submitSelection } from '../services/api.js'

const POLL_MS = 10000

// Pass useMenu().menuId. submit() and skip() return the saved selection or null.
// New in 3.1:
//   tiffin          null until staff generate the list, then
//                   { tiffinId, itemSummary, block, roomNumber, status, confirmedAt,
//                     statusTimes: { packedAt?, outForDeliveryAt?, deliveredAt? } }
//   tiffinLoading   true until the first check has finished
//   tiffinError     error from the last check (the next check still runs)
export function useSelections(menuId) {
  const menu = useMemo(() => ({ id: menuId }), [menuId])
  const request = useRef(null)
  const [result, setResult] = useState(null)
  const [tracking, setTracking] = useState(null) // { menu, tiffin, error }
  const current = result?.menu === menu ? result : null
  const loading = Boolean(menuId) && current === null

  // follow the tiffin only when the student has a real selection (not a skip)
  const hasMeal = Boolean(current?.selection && !current.selection.skip)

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

  // Step 3.1: check the tiffin now, then again every 10 seconds until it is delivered.
  useEffect(() => {
    if (!menu.id || !hasMeal) return

    let active = true
    let timer = null

    async function check() {
      let delivered = false
      try {
        const tiffin = await getMyTiffin(menu.id)
        delivered = tiffin?.status === 'delivered'
        if (active) setTracking({ menu, tiffin, error: null })
      } catch (error) {
        if (active) setTracking((prev) => ({ menu, tiffin: prev?.menu === menu ? prev.tiffin : null, error }))
      }
      if (active && !delivered) timer = setTimeout(check, POLL_MS)
    }

    check()
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [menu, hasMeal])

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

  const trackingNow = hasMeal && tracking?.menu === menu ? tracking : null

  return {
    selection: current?.selection ?? null,
    loading,
    submitting: current?.submitting ?? false,
    error: current?.error ?? null,
    tiffin: trackingNow?.tiffin ?? null,
    tiffinLoading: hasMeal && trackingNow === null,
    tiffinError: trackingNow?.error ?? null,
    submit: (optionId) => save(() => submitSelection({ menuId, optionId })),
    skip: () => save(() => skipToday(menuId)),
  }
}
