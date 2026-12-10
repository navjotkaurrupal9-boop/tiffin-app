// Owner: Harleen
// Step 2.2: Load today's menu through the shared API and display its cutoff.

import { useEffect, useState } from 'react'
import { getTodayMenu } from '../services/api.js'
import { cutoffCheck } from '../utils/cutoffCheck.js'
import { todayMenuId } from '../utils/dateUtils.js'

export function useMenu() {
  const [now, setNow] = useState(() => new Date())
  const [revision, setRevision] = useState(0)
  const [result, setResult] = useState(null)
  const day = todayMenuId(now)

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    let active = true

    async function loadMenu() {
      try {
        const menu = await getTodayMenu()
        if (active) setResult({ day, revision, menu, error: null })
      } catch (error) {
        if (active) setResult({ day, revision, menu: null, error })
      }
    }

    loadMenu()
    return () => {
      active = false
    }
  }, [day, revision])

  const current = result?.day === day && result.revision === revision ? result : null
  const menu = current?.menu ?? null
  const cutoffTime = menu?.cutoffTime ?? null

  return {
    menu,
    menuId: menu?.menuId ?? null,
    cutoffTime,
    loading: current === null,
    error: current?.error ?? null,
    ...cutoffCheck(cutoffTime, now),
    refresh: () => setRevision((value) => value + 1),
  }
}