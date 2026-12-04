import type { GameState, JournalRow, Project } from './types.ts'
import { campaignCosts, genres, million, roles, scripts, stageCost } from './catalog.ts'
import { calendar, physicalCost, stageDurations, stageHeld, studioReceipts, talentCost } from './selectors.ts'

const integer = (n: unknown, low = 0, high = Number.MAX_SAFE_INTEGER): n is number =>
  typeof n === 'number' && Number.isSafeInteger(n) && n >= low && n <= high
const string = (s: unknown, max = 160, min = 1): s is string =>
  typeof s === 'string' && s.length >= min && s.length <= max
const object = (v: unknown): v is Record<string, unknown> =>
  v !== null && typeof v === 'object' && !Array.isArray(v)
const unique = (values: string[]) => new Set(values).size === values.length
const phases = [
  'Draft',
  'Development',
  'Pre-production',
  'Filming',
  'Post-production',
  'Ready',
  'Released',
  'Catalog',
  'Shelved',
]
const costs = [
  'Development',
  'Talent',
  'Stage',
  'Production',
  'Termination',
  'Marketing',
  'Overhead',
  'Interest',
]
const categories = [...costs, 'Financing', 'Theatrical', 'Library']
const byProject = [
  'Development',
  'Talent',
  'Stage',
  'Production',
  'Termination',
  'Marketing',
  'Theatrical',
  'Library',
]

function validFilm(s: GameState, p: Project, ledger: JournalRow[]) {
  const date = (value: unknown) => integer(value, 0, s.weekIndex)
  if (
    !string(p.id) ||
    !string(p.title, 80) ||
    !string(p.logline, 400, 0) ||
    !genres.includes(p.genre) ||
    !integer(p.budget, million, 250 * million) ||
    !phases.includes(p.phase) ||
    !date(p.createdWeek) ||
    !(p.scriptId === 'original' || scripts.some((script) => script.id === p.scriptId)) ||
    (p.rating !== undefined && !['G', 'PG', 'PG-13', 'R'].includes(p.rating)) ||
    (p.targetAudience !== undefined &&
      !['Mainstream', 'Families', 'Genre fans', 'Prestige'].includes(p.targetAudience))
  )
    return false
  if (
    !object(p.cast) ||
    !Object.entries(p.cast).every(([role, id]) => s.talent.some((t) => t.id === id && t.role === role)) ||
    typeof p.stageBooked !== 'boolean' ||
    !(p.campaign === null || Object.hasOwn(campaignCosts, p.campaign)) ||
    ![p.spent, p.committed, p.gross, p.opening, p.receipts, p.library, p.stageWeek, p.stageWeeks].every((n) =>
      integer(n),
    )
  )
    return false
  const durations = stageDurations(p)
  const expectedWeeks = Object.hasOwn(durations, p.phase) ? durations[p.phase as keyof typeof durations] : 0
  if (
    p.stageWeeks !== expectedWeeks ||
    p.stageWeek > expectedWeeks ||
    (expectedWeeks && p.phase !== 'Development' && p.stageWeek === expectedWeeks)
  )
    return false
  const inTheaters = p.phase === 'Released' || p.phase === 'Catalog'
  if (inTheaters !== (p.releasedAt !== null) || (p.phase === 'Catalog') !== (p.closedAt !== null)) return false
  if (p.releaseWeek !== null && (!integer(p.releaseWeek, p.createdWeek, s.weekIndex + 520) || !p.campaign))
    return false
  if (p.phase === 'Ready' && p.releaseWeek !== null && p.releaseWeek <= s.weekIndex) return false
  if (
    !['Draft', 'Development', 'Shelved'].includes(p.phase) &&
    (!p.stageBooked || !roles.every((role) => p.cast[role]))
  )
    return false
  if (p.phase === 'Shelved' && (p.stageBooked || Object.keys(p.cast).length || p.committed || p.campaign))
    return false
  if (!['Ready', 'Released', 'Catalog'].includes(p.phase) && p.releaseWeek !== null) return false
  if (
    !Array.isArray(p.boxOffice) ||
    p.boxOffice.length > 16 ||
    !p.boxOffice.every(
      (b, i) =>
        date(b.week) &&
        b.week === (p.releasedAt ?? 0) + i &&
        integer(b.domestic) &&
        integer(b.international) &&
        b.domestic % 1200 === 0 &&
        b.international % 800 === 0 &&
        b.receipts === studioReceipts(b.domestic, b.international),
    )
  )
    return false
  if (inTheaters) {
    if (
      !date(p.releasedAt) ||
      p.releasedAt !== p.releaseWeek ||
      !p.boxOffice.length ||
      ![p.critic, p.audience, p.quality].every((n) => integer(n, 0, 100))
    )
      return false
    if ((p.closedAt ?? s.weekIndex) !== p.boxOffice.at(-1)?.week) return false
    if (p.closedAt !== null && (!date(p.closedAt) || p.boxOffice.length < 6)) return false
    if (p.opening > p.boxOffice[0].domestic + p.boxOffice[0].international) return false
  } else if (p.boxOffice.length || p.opening || [p.critic, p.audience, p.quality].some((v) => v !== null))
    return false
  if (
    p.gross !== p.boxOffice.reduce((sum, b) => sum + b.domestic + b.international, 0) ||
    p.receipts !== p.boxOffice.reduce((sum, b) => sum + b.receipts, 0)
  )
    return false
  if (
    p.spent !== -ledger.reduce((sum, r) => sum + Math.min(0, r.amount), 0) ||
    p.receipts !== ledger.reduce((sum, r) => sum + (r.category === 'Theatrical' ? r.amount : 0), 0) ||
    p.library !== ledger.reduce((sum, r) => sum + (r.category === 'Library' ? r.amount : 0), 0)
  )
    return false
  const reservedContracts = (p.stageBooked ? stageCost : 0) + talentCost(s, p)
  let remaining = 0
  if (p.phase === 'Draft' || p.phase === 'Development') remaining = reservedContracts
  else if (p.phase === 'Pre-production' || p.phase === 'Filming' || p.phase === 'Post-production') {
    const signed = p.phase === 'Pre-production' && p.stageWeek === 0 ? reservedContracts : 0
    remaining =
      physicalCost(p) +
      signed +
      ledger.reduce((sum, r) => sum + (r.category === 'Production' ? r.amount : 0), 0)
  }
  return remaining === p.committed
}

// Parse untrusted JSON structurally before exposing a GameState to rendering or the reducer.
export function validateSave(value: unknown): value is GameState {
  if (!object(value) || value.schemaVersion !== 1) return false
  try {
    const s = value as unknown as GameState
    if (
      !integer(s.seed, 0, 4294967295) ||
      !integer(s.weekIndex, 0, 520000) ||
      !integer(s.revision, s.weekIndex) ||
      !string(s.studioName, 80) ||
      !string(s.executive, 80) ||
      !['Relaxed', 'Standard', 'Executive', 'Sandbox'].includes(s.difficulty) ||
      ![s.cash, s.openingCash, s.debt, s.xp, s.dp].every((n) => integer(n)) ||
      s.openingCash !== { Relaxed: 40, Standard: 25, Executive: 15, Sandbox: 250 }[s.difficulty] * million ||
      !integer(s.reputation, 0, 100) ||
      !integer(s.prestige, 0, 100) ||
      !integer(s.level, 1, 20) ||
      (s.debt === 0 ? s.loanStart !== null : !integer(s.loanStart, 0, s.weekIndex))
    )
      return false
    if (
      ![s.projects, s.journal, s.rivals, s.talent, s.awards, s.notices].every(Array.isArray) ||
      !object(s.demand) ||
      !genres.every((g) => integer(s.demand[g], 0, 100))
    )
      return false
    if (
      s.talent.length !== 36 ||
      !unique(s.talent.map((t) => t.id)) ||
      !s.talent.every(
        (t) =>
          string(t.id) &&
          string(t.name) &&
          roles.includes(t.role) &&
          genres.includes(t.genre) &&
          integer(t.craft, 0, 100) &&
          integer(t.starPower, 0, 100) &&
          integer(t.fee, 1, 100 * million) &&
          integer(t.availableFrom),
      )
    )
      return false
    if (roles.some((role) => s.talent.filter((t) => t.role === role).length !== (role === 'Actor' ? 20 : 8)))
      return false
    if (
      !s.projects.every((p, i) => p.id === 'film-' + (i + 1)) ||
      !unique(s.projects.filter((p) => p.scriptId !== 'original').map((p) => p.scriptId))
    )
      return false
    const projectIds = new Set(s.projects.map((p) => p.id))
    const ledger = new Map<string, JournalRow[]>()
    let cash = s.openingCash
    let debt = 0
    if (!unique(s.journal.map((row) => row.id))) return false
    for (const row of s.journal) {
      if (
        !string(row.id) ||
        !integer(row.week, 0, s.weekIndex) ||
        !integer(row.dueWeek, row.week, s.weekIndex + 2) ||
        !integer(row.amount, -Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER) ||
        !categories.includes(row.category) ||
        !string(row.description, 300) ||
        typeof row.paid !== 'boolean' ||
        (byProject.includes(row.category) ? !projectIds.has(row.projectId ?? '') : row.projectId !== null)
      )
        return false
      if (
        (costs.includes(row.category) && row.amount > 0) ||
        (['Theatrical', 'Library'].includes(row.category) && row.amount < 0) ||
        (row.paid && row.dueWeek > s.weekIndex) ||
        (!row.paid && row.amount >= 0 && row.dueWeek <= s.weekIndex)
      )
        return false
      if (row.paid) cash += row.amount
      if (row.paid && row.category === 'Financing' && (row.amount < 0 || row.id.startsWith('loan-')))
        debt += row.amount
      if (row.projectId) {
        const rows = ledger.get(row.projectId) ?? []
        rows.push(row)
        ledger.set(row.projectId, rows)
      }
    }
    if (
      s.cash !== cash ||
      s.debt !== debt ||
      s.debt > 3 * million ||
      !s.projects.every((p) => validFilm(s, p, ledger.get(p.id) ?? []))
    )
      return false
    const active = s.projects.filter((p) =>
      ['Draft', 'Development', 'Pre-production', 'Filming'].includes(p.phase),
    )
    if (
      active.filter(stageHeld).length > 1 ||
      active.filter((p) => p.phase === 'Development').length > 1 ||
      !unique(active.flatMap((p) => Object.values(p.cast)))
    )
      return false
    if (
      !unique(s.rivals.map((r) => r.id)) ||
      !s.rivals.every(
        (r) =>
          string(r.id) &&
          string(r.studio) &&
          string(r.title) &&
          genres.includes(r.genre) &&
          integer(r.week) &&
          integer(r.gross) &&
          integer(r.score, 0, 100),
      )
    )
      return false
    if (
      s.notices.length > 120 ||
      !unique(s.notices.map((n) => n.id)) ||
      !s.notices.every((n) => string(n.id) && string(n.text, 500) && integer(n.week, 0, s.weekIndex))
    )
      return false
    if (
      !unique(s.awards.map((a) => a.category + '-' + a.year)) ||
      !s.awards.every(
        (a) =>
          integer(a.year, 2025, calendar(s.weekIndex).year - 1) &&
          a.category === 'Best Picture' &&
          string(a.title) &&
          string(a.studio) &&
          (a.projectId === null
            ? s.rivals.some(
                (r) => r.studio === a.studio && r.title === a.title && calendar(r.week).year === a.year,
              )
            : s.projects.some(
                (p) =>
                  p.id === a.projectId &&
                  p.title === a.title &&
                  p.releasedAt !== null &&
                  calendar(p.releasedAt).year === a.year,
              )),
      )
    )
      return false
    return true
  } catch {
    return false
  }
}
