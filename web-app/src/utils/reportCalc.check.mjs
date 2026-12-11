// Quick check of reportCalc.js against sample data. Run:  node src/utils/reportCalc.check.mjs
// Prints PASS / FAIL for each number. (Step 3.5 is done when every line says PASS.)

import { computeDailyReport, computeComplaintStats } from './reportCalc.js'

let failed = false
const check = (name, ok) => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}`)
  if (!ok) failed = true
}

// ---- sample day: 7 tiffins, 2 students skipped ----
const menu = {
  menuId: '2026-12-11',
  options: [
    { optionId: 'roti-sabji-a', label: 'Roti + Sabji A' },
    { optionId: 'rice-sabji-b', label: 'Rice + Sabji B' },
    { optionId: 'roti-rice-dal', label: 'Roti + Rice + Dal' },
  ],
}
const tiffins = [
  { block: 'Block 30', optionId: 'roti-sabji-a' },
  { block: 'Block 30', optionId: 'rice-sabji-b' },
  { block: 'Block 30', optionId: 'roti-sabji-a' },
  { block: 'Block 30', optionId: 'roti-rice-dal' },
  { block: 'Block 31', optionId: 'rice-sabji-b' },
  { block: 'Block 31', optionId: 'roti-sabji-a' },
  { block: 'Block 32', optionId: 'roti-sabji-a' },
]
const r = computeDailyReport(menu, tiffins, 2)
check('total tiffins = 7', r.totalTiffins === 7)
check('skipped = 2', r.skipped === 2)
check('skip rate = 2 / 9 = 0.222', r.skipRate === 0.222)
check('per block = 30:4, 31:2, 32:1', JSON.stringify(r.perBlock.map((b) => [b.block, b.count])) === '[["Block 30",4],["Block 31",2],["Block 32",1]]')
check('per option = A:4, B:2, Dal:1', JSON.stringify(r.perOption.map((o) => o.count)) === '[4,2,1]')
check('option counts add up to total', r.perOption.reduce((a, o) => a + o.count, 0) === r.totalTiffins)
check('block counts add up to total', r.perBlock.reduce((a, b) => a + b.count, 0) === r.totalTiffins)

const empty = computeDailyReport(menu, [], 0)
check('empty day: skip rate 0, no crash', empty.skipRate === 0 && empty.perBlock.length === 0 && empty.perOption.every((o) => o.count === 0))
check('nobody skipped: skip rate 0', computeDailyReport(menu, tiffins, 0).skipRate === 0)

// ---- sample complaints (today = 11 Dec 2026) ----
const now = new Date(2026, 11, 11, 15, 0)
const day = (ago) => new Date(2026, 11, 11 - ago, 10, 0)
const complaints = [
  { category: 'wrong_item', status: 'pending', createdAt: day(0) },
  { category: 'wrong_item', status: 'resolved', createdAt: day(1) },
  { category: 'late_delivery', status: 'pending', createdAt: day(1) },
  { category: 'quality', status: 'resolved', createdAt: day(3) },
  { category: 'something-else', status: 'pending', createdAt: day(6) },
  { category: 'quality', status: 'pending', createdAt: day(10) }, // older than 7 days
]
const c = computeComplaintStats(complaints, now)
check('complaints total = 6, pending = 4, resolved = 2', c.total === 6 && c.pending === 4 && c.resolved === 2)
check('by category: wrong 2, late 1, quality 2, other 1', JSON.stringify(c.byCategory) === '{"wrong_item":2,"late_delivery":1,"quality":2,"other":1}')
check('trend has 7 days, oldest first, ends today', c.trend.length === 7 && c.trend[0].date === '2026-12-05' && c.trend[6].date === '2026-12-11')
check('trend counts: today 1, yesterday 2, 3 days ago 1, 6 days ago 1', JSON.stringify(c.trend.map((t) => t.count)) === '[1,0,0,1,0,2,1]')

process.exitCode = failed ? 1 : 0
