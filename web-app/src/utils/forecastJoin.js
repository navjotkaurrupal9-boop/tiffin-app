// Owner: Navjot
// Step 4.2: Pure helper: combine the ML service's answer with today's menu and the day's real counts.
// No network here, so it can be checked with plain sample data.

/**
 * @param {{menu: {options: {optionId: string, label: string}[]} | null,
 *          rows: {optionId: string, predictedCount: number}[],
 *          report: {totalTiffins: number, perOption: {optionId: string, count: number}[]} | null}} input
 * @returns {{optionId: string, label: string, predictedCount: number | null, actualCount: number | null}[]}
 *   actualCount is null until the packing list has been generated (no real counts exist before that).
 *   predictedCount is null for a meal the forecast model has never seen.
 */
export function joinForecast({ menu, rows, report }) {
  const predicted = new Map(rows.map((r) => [r.optionId, r.predictedCount]))
  const actual =
    report && report.totalTiffins > 0 ? new Map(report.perOption.map((o) => [o.optionId, o.count])) : null

  const meals = menu?.options?.length
    ? menu.options.map((o) => ({ optionId: o.optionId, label: o.label }))
    : rows.map((r) => ({ optionId: r.optionId, label: r.optionId }))

  return meals.map((m) => ({
    optionId: m.optionId,
    label: m.label,
    predictedCount: predicted.has(m.optionId) ? predicted.get(m.optionId) : null,
    actualCount: actual ? (actual.get(m.optionId) ?? 0) : null,
  }))
}
