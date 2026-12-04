import { campaignCosts, clamp, million, roles, stageCost } from './catalog.ts'
import type { Audience, GameState, Genre, Project, Rating, Talent } from './types.ts'

export function calendar(index: number) {
  const year = 2025 + Math.floor(index / 52)
  const week = (index % 52) + 1
  const quarter = Math.floor((week - 1) / 13) + 1
  const month = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][
    Math.floor(((week - 1) * 12) / 52)
  ]
  return {
    year,
    week,
    quarter,
    month,
    label: month + ' · Week ' + String(week).padStart(2, '0') + ', ' + year,
  }
}
export const developmentCost = (p: Project) => Math.round(p.budget * 0.08)
export const physicalCost = (p: Project) => Math.round(p.budget * 0.5)
export const talentCost = (s: GameState, p: Project) =>
  s.talent.reduce((sum, t) => sum + (p.cast[t.role] === t.id ? t.fee : 0), 0)
export function productionCost(s: GameState, p: Project) {
  const unfilled = roles.filter((role) => !p.cast[role])
  const minimumFees = unfilled.reduce(
    (sum, role) => sum + Math.min(...s.talent.filter((t) => t.role === role).map((t) => t.fee)),
    0,
  )
  const development = s.journal.find((r) => r.projectId === p.id && r.category === 'Development')
  const termination = s.journal
    .filter((r) => r.projectId === p.id && r.category === 'Termination')
    .reduce((sum, r) => sum - r.amount, 0)
  return (
    (development ? -development.amount : developmentCost(p)) +
    termination +
    physicalCost(p) +
    stageCost +
    talentCost(s, p) +
    minimumFees
  )
}
export const commitments = (s: GameState) =>
  s.projects.reduce((sum, p) => sum + p.committed, 0) +
  s.journal.reduce((sum, row) => sum + (!row.paid && row.amount < 0 ? -row.amount : 0), 0)
export const availableCash = (s: GameState) => s.cash - commitments(s)
export const distress = (s: GameState) =>
  s.journal.reduce(
    (sum, row) => sum + (!row.paid && row.amount < 0 && row.dueWeek <= s.weekIndex ? -row.amount : 0),
    0,
  )
export function talentAvailable(s: GameState, t: Talent, projectId?: string) {
  return (
    t.availableFrom <= s.weekIndex &&
    !s.projects.some(
      (p) =>
        p.id !== projectId &&
        p.cast[t.role] === t.id &&
        (p.phase === 'Draft' ||
          p.phase === 'Development' ||
          p.phase === 'Pre-production' ||
          p.phase === 'Filming'),
    )
  )
}
export const stageHeld = (p: Project) =>
  p.stageBooked && ['Draft', 'Development', 'Pre-production', 'Filming'].includes(p.phase)
export function stageDurations(p: Project) {
  const large = p.budget >= 7 * million
  return { Development: 4, 'Pre-production': 5, Filming: large ? 12 : 10, 'Post-production': large ? 6 : 5 }
}
export function projectProgress(p: Project) {
  if (p.phase === 'Draft' || p.phase === 'Shelved') return 0
  const durations = stageDurations(p)
  let completed = 0
  for (const [phase, weeks] of Object.entries(durations)) {
    if (p.phase === phase)
      return Math.round((100 * (completed + p.stageWeek)) / Object.values(durations).reduce((a, b) => a + b))
    completed += weeks
  }
  return 100
}
export function competition(s: GameState, genre: Genre, week: number): 'Low' | 'Moderate' | 'High' {
  const score = s.rivals.reduce((sum, r) => {
    const distance = Math.abs(week - r.week)
    return sum + (distance <= 1 ? (r.genre === genre ? 2 : 1) * (distance ? 0.6 : 1) : 0)
  }, 0)
  return score >= 1.2 ? 'High' : score >= 0.5 ? 'Moderate' : 'Low'
}
export function audienceFit(genre: Genre, target: Audience = 'Mainstream', rating: Rating = 'PG-13') {
  const genreFan = ['Action', 'Horror', 'Thriller', 'Sci-Fi'].includes(genre)
  if (target === 'Families') {
    const access = { G: 94, PG: 89, 'PG-13': 60, R: 32 }[rating]
    return genre === 'Horror' || genre === 'Thriller' ? access - 12 : access
  }
  if (target === 'Genre fans') return (genreFan ? 84 : 63) + (rating === 'R' && genreFan ? 5 : 0)
  if (target === 'Prestige') return genre === 'Drama' ? 92 : 70
  return rating === 'R' ? 67 : 77
}

export function openingEstimate(s: GameState, p: Project, week: number) {
  const star = s.talent.find((t) => t.id === p.cast.Actor)?.starPower ?? 43
  const campaign = p.campaign ? campaignCosts[p.campaign] : campaignCosts.Grassroots
  const launch = s.journal.find((row) => row.projectId === p.id && row.category === 'Marketing')
  const weeksBeyondCampaign = launch ? Math.max(0, week - launch.week - 8) : 0
  const reach = 0.66 + 0.3 * Math.log1p(campaign / (0.5 * million)) * 0.98 ** weeksBeyondCampaign
  const audience = 0.82 + audienceFit(p.genre, p.targetAudience, p.rating) / 400
  const pressure = { Relaxed: 0.75, Standard: 1, Executive: 1.25, Sandbox: 1 }[s.difficulty]
  const crowd = 1 - pressure * { Low: 0, Moderate: 0.12, High: 0.28 }[competition(s, p.genre, week)]
  const season = 1 + 0.08 * Math.cos((week / 52) * Math.PI * 2)
  return (
    7.6 *
    million *
    (p.budget / (5 * million)) ** 0.38 *
    (0.7 + star / 150) *
    (0.54 + s.demand[p.genre] / 130) *
    reach *
    audience *
    crowd *
    season
  )
}
export function forecast(s: GameState, p: Project) {
  const week = p.releaseWeek ?? s.weekIndex + Math.max(1, Math.ceil((100 - projectProgress(p)) * 0.23))
  const estimate = p.closedAt !== null ? p.gross : Math.max(p.gross, openingEstimate(s, p, week) * 3.0)
  const uncertainty = { Relaxed: 0.25, Standard: 0.33, Executive: 0.42, Sandbox: 0.33 }[s.difficulty]
  const spread = p.closedAt !== null ? 0 : p.releasedAt !== null ? 0.14 : uncertainty
  return {
    low: Math.max(p.gross, Math.round(estimate * (1 - spread))),
    base: Math.round(estimate),
    high: Math.round(estimate * (1 + spread)),
    drivers: [
      p.genre + ' demand ' + s.demand[p.genre] + '/100',
      competition(s, p.genre, week) + ' competition',
      (p.campaign ?? 'Unbooked') + ' campaign',
    ],
  }
}
export function studioReceipts(domestic: number, international: number) {
  const rentals = Math.round(domestic * 0.5 + international * 0.4)
  return rentals - Math.round(rentals * 0.1)
}
export const projectProfit = (p: Project) => p.receipts + p.library - p.spent

export function incurredFilmCosts(state: GameState, project: Project) {
  const marketing = state.journal.reduce(
    (total, row) =>
      row.projectId === project.id && row.category === 'Marketing' ? total - row.amount : total,
    0,
  )
  // The production ledger includes development, talent, stage rental and contract termination.
  return { production: project.spent - marketing, marketing }
}
export function projectRecords(
  s: GameState,
  metric: 'gross' | 'opening' | 'profit' | 'roi' = 'gross',
): Project[] {
  const score = (p: Project) => {
    const profit = projectProfit(p)
    if (metric === 'roi') return profit / Math.max(1, p.spent)
    if (metric === 'profit') return profit
    return p[metric]
  }
  return s.projects
    .filter((p) => p.releasedAt !== null && (metric !== 'roi' || (p.closedAt !== null && p.spent >= million)))
    .sort(
      (a, b) => score(b) - score(a) || (a.releasedAt ?? 0) - (b.releasedAt ?? 0) || a.id.localeCompare(b.id),
    )
}
export function merit(s: GameState, p: Project) {
  const byRole = (role: Talent['role']) => s.talent.find((t) => t.id === p.cast[role])!
  const writer = byRole('Writer'),
    director = byRole('Director'),
    actor = byRole('Actor')
  const fit = (t: Talent) => (t.genre === p.genre ? 92 : 58)
  const technical = 52 + 24 * Math.min(1, p.budget / (5 * million))
  return clamp(
    0,
    100,
    0.3 * (writer.craft * 0.85 + fit(writer) * 0.15) +
      0.25 * (director.craft * 0.7 + fit(director) * 0.3) +
      0.2 * (actor.craft * 0.75 + fit(actor) * 0.25) +
      0.25 * technical,
  )
}
