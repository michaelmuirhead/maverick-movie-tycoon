import test from 'node:test'
import assert from 'node:assert/strict'
import {
  applyCommand,
  availableCash,
  calendar,
  campaignCosts,
  commitments,
  developmentCost,
  distress,
  newCareer,
  productionCost,
  projectProgress,
  projectRecords,
  scripts,
  stageCost,
  studioReceipts,
  talentAvailable,
  validateSave,
  weeklyOverhead,
} from '../src/sim/index.ts'
import type { Command, GameState } from '../src/sim/index.ts'
import { roll } from '../src/sim/catalog.ts'
import { audienceFit, openingEstimate } from '../src/sim/selectors.ts'

const m = 100_000_000
const film = 'film-1'
const advance = (s: GameState) => run(s, { type: 'ADVANCE_WEEK' })
test('rating and audience fit affect opening demand, and a delayed campaign loses reach', () => {
  assert.ok(audienceFit('Comedy', 'Families', 'PG') > audienceFit('Comedy', 'Families', 'R'))
  const state = ready(42)
  const project = { ...state.projects[0], targetAudience: 'Families' as const }
  const opening = state.weekIndex + 1
  assert.ok(
    openingEstimate(state, { ...project, rating: 'PG' }, opening) >
      openingEstimate(state, { ...project, rating: 'R' }, opening),
  )
  const recentCampaign = {
    ...state,
    journal: state.journal.map((row) =>
      row.category === 'Marketing' ? { ...row, week: state.weekIndex } : row,
    ),
  }
  assert.ok(openingEstimate(recentCampaign, project, opening) > openingEstimate(state, project, opening))
  const relaxed = newCareer({ seed: 42, difficulty: 'Relaxed' })
  const executive = newCareer({ seed: 42, difficulty: 'Executive' })
  assert.ok(relaxed.talent[0].fee < executive.talent[0].fee)
})
function run(s: GameState, command: Command) {
  const result = applyCommand(s, command)
  assert.equal(result.ok, true, JSON.stringify(command) + ' — ' + result.message)
  assert.ok(validateSave(result.state), 'State must remain importable after ' + JSON.stringify(command))
  return result.state
}
function weeks(s: GameState, count: number) {
  for (let i = 0; i < count; i++) s = advance(s)
  return s
}
function reject(s: GameState, c: Command, error: RegExp) {
  const before = JSON.stringify(s)
  const result = applyCommand(s, c)
  assert.equal(result.ok, false)
  assert.match(result.message, error)
  assert.equal(result.state, s)
  assert.equal(JSON.stringify(s), before)
}
function drafted(seed = 42, budget?: number) {
  return run(newCareer({ seed }), { type: 'CREATE_PROJECT', scriptId: 'harbor-point', budget })
}
function assembled(s: GameState) {
  s = run(s, { type: 'DEVELOP', projectId: film })
  for (const role of ['Writer', 'Director', 'Actor'] as const) {
    const t = s.talent
      .filter((t) => t.role === role && talentAvailable(s, t))
      .sort((a, b) => a.fee - b.fee)[0]
    s = run(s, { type: 'CAST', projectId: film, talentId: t.id })
  }
  s = run(s, { type: 'BOOK_STAGE', projectId: film })
  return weeks(s, 4)
}
function ready(seed = 42) {
  let s = run(assembled(drafted(seed)), { type: 'GREENLIGHT', projectId: film })
  s = run(s, { type: 'CAMPAIGN', projectId: film, campaign: 'Spotlight' })
  return weeks(s, 20)
}
function released(seed = 42) {
  let s = ready(seed)
  return advance(run(s, { type: 'SCHEDULE', projectId: film, week: s.weekIndex + 1 }))
}

test('new career starts with three original scripts, a reproducible random stream and 36 unique people', () => {
  const s = newCareer({ seed: 42 })
  assert.equal(roll(42, 'craft', 'actor-1'), 0.31716038356535137)
  assert.deepEqual(s, newCareer({ seed: 42 }))
  assert.notDeepEqual(s.talent, newCareer({ seed: 43 }).talent)
  assert.deepEqual(
    scripts.map((p) => [p.title, p.budget]),
    [
      ['Harbor Point', 5 * m],
      ['Second Chances', 3 * m],
      ['Black Ridge', 9 * m],
    ],
  )
  assert.equal(s.cash, 25 * m)
  assert.deepEqual([s.reputation, s.prestige, s.debt, s.dp, s.projects.length], [20, 10, 0, 0, 0])
  assert.equal(new Set(s.rivals.map((r) => r.studio)).size, 3)
  assert.deepEqual(
    ['Actor', 'Director', 'Writer'].map((role) => s.talent.filter((t) => t.role === role).length),
    [20, 8, 8],
  )
  assert.deepEqual(calendar(52), {
    year: 2026,
    week: 1,
    quarter: 1,
    month: 'Jan',
    label: 'Jan · Week 01, 2026',
  })
  assert.equal(calendar(51).week, 52)
  assert.equal(validateSave(s), true)
})

test('draft creation is free and all stage, screenplay and availability gates reject atomically', () => {
  let s = drafted()
  const firstCash = s.cash
  assert.equal(availableCash(s), firstCash)
  reject(s, { type: 'CREATE_PROJECT', scriptId: 'harbor-point' }, /already/)
  reject(s, { type: 'GREENLIGHT', projectId: film }, /development/)
  reject(s, { type: 'SCHEDULE', projectId: film, week: 5 }, /post-production/)
  s = run(s, { type: 'DEVELOP', projectId: film })
  assert.equal(s.cash, firstCash - developmentCost(s.projects[0]))
  s = weeks(s, 2)
  assert.equal(s.projects[0].stageWeek, 0)
  const writer = s.talent.find((t) => t.role === 'Writer' && talentAvailable(s, t))!
  s = run(s, { type: 'CAST', projectId: film, talentId: writer.id })
  s = run(s, { type: 'BOOK_STAGE', projectId: film })
  assert.equal(commitments(s), writer.fee + stageCost)
  const cash = s.cash
  s = run(s, { type: 'CREATE_PROJECT', scriptId: 'black-ridge' })
  reject(s, { type: 'CAST', projectId: 'film-2', talentId: writer.id }, /unavailable/)
  reject(s, { type: 'BOOK_STAGE', projectId: 'film-2' }, /booked/)
  reject(s, { type: 'DEVELOP', projectId: 'film-2' }, /occupied/)
  assert.equal(s.cash, cash)
  s = weeks(s, 4)
  reject(s, { type: 'GREENLIGHT', projectId: film }, /actor/)
})

test('underfunded plan reports exact gap; signed costs remain intact and shelved development can resume', () => {
  let s = assembled(drafted(42, 100 * m))
  const gap = (50 * m + campaignCosts.Grassroots - availableCash(s)) / 100
  reject(
    s,
    { type: 'GREENLIGHT', projectId: film },
    new RegExp(gap.toLocaleString('en-US').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')),
  )
  const oldCash = s.cash,
    oldSpend = s.projects[0].spent,
    fee = Math.round(s.projects[0].committed * 0.1)
  s = run(s, { type: 'SHELVE', projectId: film })
  assert.equal(s.projects[0].phase, 'Shelved')
  assert.equal(s.projects[0].committed, 0)
  assert.equal(s.projects[0].spent, oldSpend + fee)
  assert.equal(s.cash, oldCash - fee)
  s = run(s, { type: 'SET_BUDGET', projectId: film, budget: 10 * m })
  const funds = s.cash
  s = run(s, { type: 'DEVELOP', projectId: film })
  assert.equal(s.cash, funds)
  assert.equal(s.journal.filter((r) => r.category === 'Development').length, 1)
})

test('production settles signed costs once, releases rental after filming, and locks title on release', () => {
  let s = assembled(drafted())
  const projectedCost = productionCost(s, s.projects[0])
  const booked = s.projects[0].committed
  s = run(s, { type: 'GREENLIGHT', projectId: film })
  assert.equal(s.projects[0].committed, booked + 2.5 * m)
  s = advance(s)
  assert.equal(s.journal.filter((r) => r.category === 'Talent').length, 1)
  s = weeks(s, 14)
  assert.equal(s.projects[0].phase, 'Post-production')
  assert.ok(
    talentAvailable(
      s,
      s.talent.find((t) => t.id === s.projects[0].cast.Actor)!,
    ),
  )
  s = run(s, {
    type: 'CREATE_PROJECT',
    scriptId: 'original',
    title: 'The Last Ferry',
    genre: 'Drama',
    budget: 3 * m,
  })
  s = run(s, { type: 'BOOK_STAGE', projectId: 'film-2' })
  s = weeks(s, 5)
  assert.equal(s.projects[0].phase, 'Ready')
  assert.equal(projectProgress(s.projects[0]), 100)
  assert.equal(s.projects[0].spent, projectedCost)
  assert.equal(s.projects[0].committed, 0)
  reject(s, { type: 'SCHEDULE', projectId: film, week: s.weekIndex + 1 }, /campaign/)
  s = run(s, { type: 'CAMPAIGN', projectId: film, campaign: 'Grassroots' })
  reject(s, { type: 'CAMPAIGN', projectId: film, campaign: 'Spotlight' }, /funded/)
  reject(s, { type: 'SCHEDULE', projectId: film, week: s.weekIndex }, /future/)
  s = run(s, { type: 'RENAME_PROJECT', projectId: film, title: 'Harbor After Dark' })
  s = advance(run(s, { type: 'SCHEDULE', projectId: film, week: s.weekIndex + 1 }))
  reject(s, { type: 'RENAME_PROJECT', projectId: film, title: 'New Name' }, /locked/)
})

test('release and reload reproduce reviews and next week, public box office is separate from cash, and library is capped', () => {
  let s = released()
  assert.deepEqual(s, released())
  const p = s.projects[0],
    first = p.boxOffice[0]
  assert.ok(p.opening > 0 && p.opening < first.domestic + first.international)
  assert.equal(p.gross, first.domestic + first.international)
  assert.equal(p.receipts, studioReceipts(first.domestic, first.international))
  assert.equal(s.journal.find((r) => r.category === 'Theatrical')?.paid, false)
  const firstCash = s.cash
  s = advance(s)
  assert.equal(s.cash, firstCash - weeklyOverhead)
  assert.deepEqual(advance(s), advance(JSON.parse(JSON.stringify(s))))
  s = advance(s)
  assert.equal(s.cash, firstCash - 2 * weeklyOverhead + first.receipts)
  while (s.projects[0].phase !== 'Catalog') s = advance(s)
  assert.equal(projectRecords(s)[0].id, film)
  assert.equal(projectRecords(s, 'roi').length, 1)
  assert.ok(s.dp >= 1 && s.xp >= 100)
  s = weeks(s, 13 * 13)
  const library = s.journal.filter((r) => r.category === 'Library')
  assert.equal(library.length, 12)
  assert.equal(library[0].amount, Math.round(s.projects[0].receipts * 0.02))
  assert.equal(library.at(-1)?.amount, Math.round(s.projects[0].receipts * 0.02 * 0.7 ** 11))
  assert.equal(
    s.projects[0].library,
    library.reduce((sum, r) => sum + r.amount, 0),
  )
  assert.equal(s.cash, s.openingCash + s.journal.filter((r) => r.paid).reduce((sum, r) => sum + r.amount, 0))
  assert.equal(new Set(s.awards.map((a) => a.year)).size, s.awards.length)
  assert.ok(s.awards.some((a) => a.year === 2025))
})

test('finance worked example and 104-week optional facility reconcile to the cent', () => {
  const receipts = studioReceipts(30 * m, 40 * m)
  assert.equal(receipts, 27.9 * m)
  assert.equal(receipts + 4 * m - 25 * m, 6.9 * m)
  let s = run(newCareer({ seed: 6 }), { type: 'DRAW_LOAN' })
  assert.equal(s.debt, 3 * m)
  assert.equal(s.cash, 28 * m)
  reject(s, { type: 'DRAW_LOAN' }, /current credit/)
  s = weeks(s, 104)
  assert.equal(s.debt, 0)
  assert.equal(s.loanStart, null)
  assert.equal(
    s.journal.filter((r) => r.category === 'Financing').reduce((a, r) => a + r.amount, 0),
    0,
  )
  assert.ok(s.journal.filter((r) => r.category === 'Interest').every((r) => r.amount < 0 && r.paid))
})

test('simultaneous openings share each regional audience pool and preserve whole ticket prices', () => {
  const s = ready(89)
  const template = s.projects[0]
  const directLedger = s.journal.filter((r) => r.projectId === template.id)
  s.difficulty = 'Sandbox'
  s.openingCash = 250 * m
  s.journal = s.journal.filter((r) => r.projectId === null)
  s.journal.push({
    id: 'equity-fixture',
    week: 0,
    dueWeek: 0,
    category: 'Financing',
    projectId: null,
    amount: 500 * m,
    paid: true,
    description: 'Financing for the release-capacity fixture',
  })
  s.projects = []
  for (let i = 1; i <= 100; i++) {
    const id = 'film-' + i
    s.projects.push({
      ...structuredClone(template),
      id,
      scriptId: 'original',
      title: 'Opening ' + i,
      releaseWeek: s.weekIndex + 1,
    })
    s.journal.push(...directLedger.map((r) => ({ ...r, id: r.id.replace(template.id, id), projectId: id })))
  }
  s.cash = s.openingCash + s.journal.reduce((sum, r) => sum + r.amount, 0)
  assert.ok(validateSave(s))
  const next = advance(s)
  const rivalShare = Math.min(0.35, next.rivals.filter((r) => r.week === next.weekIndex).length * 0.1)
  assert.equal(
    next.projects.reduce((sum, p) => sum + p.boxOffice[0].domestic / 1200, 0),
    Math.round(18_000_000 * (1 - rivalShare)),
  )
  assert.equal(
    next.projects.reduce((sum, p) => sum + p.boxOffice[0].international / 800, 0),
    Math.round(35_000_000 * (1 - rivalShare)),
  )
  assert.ok(next.projects.every((p) => p.opening < p.gross && p.opening > 0))
})

test('an unpaid bill stops time; emergency equity settles it exactly once and restores working capital', () => {
  let s = drafted(6, 250 * m)
  s = run(s, { type: 'DEVELOP', projectId: film })
  s = weeks(s, 201)
  assert.equal(s.cash, 0)
  assert.equal(distress(s), weeklyOverhead)
  reject(s, { type: 'ADVANCE_WEEK' }, /overdue/)
  reject(s, { type: 'CAST', projectId: film, talentId: 'writer-1' }, /overdue/)
  s = run(s, { type: 'RESTRUCTURE' })
  assert.equal(distress(s), 0)
  assert.equal(s.cash, m)
  assert.equal(s.reputation, 14)
  assert.equal(advance(s).cash, m - weeklyOverhead)
  reject(s, { type: 'RESTRUCTURE' }, /overdue/)
})

test('save validation rejects invalid financial totals, cross-references, types, bookings and future schema', () => {
  const s = released()
  assert.equal(validateSave(JSON.parse(JSON.stringify(s))), true)
  for (const value of [
    null,
    13,
    {},
    [],
    { ...s, schemaVersion: 2 },
    { ...s, cash: s.cash + 1 },
    { ...s, weekIndex: -1 },
    { ...s, rivals: null },
    { ...s, studioName: {} },
    { ...s, journal: [...s.journal, s.journal[0]] },
  ])
    assert.equal(validateSave(value), false)
  for (const mutate of [
    (s: GameState) => {
      s.projects[0].cast.Actor = 'unknown'
    },
    (s: GameState) => {
      s.projects[0].opening = s.projects[0].gross + 1
    },
    (s: GameState) => {
      s.projects[0].committed++
    },
    (s: GameState) => {
      s.projects[0].boxOffice[0].receipts++
    },
    (s: GameState) => {
      s.journal.find((r) => r.projectId)!.projectId = 'missing'
    },
  ]) {
    const broken = structuredClone(s)
    mutate(broken)
    assert.equal(validateSave(broken), false)
  }
})
