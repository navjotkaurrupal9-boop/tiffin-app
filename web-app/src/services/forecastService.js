// Owner: Navjot
// Step 4.2: Real forecast service: ask the local ML service for tomorrow's demand per meal.
// Plugged into api.js. Screens call getForecast from api.js, never this file.
//
// The ML service (python, port 8000) must be running:  cd ml-service  then  uvicorn app:app

import { ApiError } from './api.js'
import { getMenu } from './menuService.js'
import { getDailyReport } from './reportService.js'
import { joinForecast } from '../utils/forecastJoin.js'

const ML_URL = (import.meta.env.VITE_ML_SERVICE_URL || 'http://localhost:8000').replace(/\/+$/, '')

async function fetchModelRows(menuId) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 8000)
  let res
  try {
    res = await fetch(`${ML_URL}/forecast?menuId=${encodeURIComponent(menuId)}`, { signal: controller.signal })
  } catch {
    throw new ApiError(
      'network',
      'Could not reach the ML service. Start it: open the ml-service folder and run  uvicorn app:app',
    )
  } finally {
    clearTimeout(timer)
  }

  if (res.status === 422) {
    const body = await res.json().catch(() => null)
    throw new ApiError('invalid', typeof body?.detail === 'string' ? body.detail : 'No forecast is available for this date')
  }
  if (res.status === 503) {
    throw new ApiError('network', 'The forecast model is not trained yet. Run train_model.py in ml-service/forecasting.')
  }
  if (!res.ok) throw new ApiError('unknown', `The ML service answered with an error (${res.status})`)
  return res.json()
}

/** Predicted demand per meal for a day, next to the real counts once the packing list exists. */
export async function getForecast(menuId) {
  if (!menuId) throw new ApiError('invalid', 'Missing menu')
  const rows = await fetchModelRows(menuId)

  // Menu labels and real counts are nice to have: the forecast still works without them.
  const [menu, report] = await Promise.all([
    getMenu(menuId).catch(() => null),
    getDailyReport(menuId).catch(() => null),
  ])

  const result = joinForecast({ menu, rows, report })
  if (result.length === 0 || result.every((r) => r.predictedCount === null)) {
    throw new ApiError(
      'not-found',
      'The forecast model does not know the meals on this menu. Retrain it with data for these meals.',
    )
  }
  return result
}
