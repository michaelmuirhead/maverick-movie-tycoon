import type {
  CareerOptions,
  Command,
  CommandResult,
  Difficulty,
  GameState,
  Genre,
  JournalRow,
  Project,
} from './types.ts'
import {
  campaignCosts,
  clamp,
  createTalent,
  creditLimit,
  genres,
  million,
  rivalsForYear,
  roles,
  roll,
  scripts,
  stageCost,
  weeklyOverhead,
} from './catalog.ts'
import {
  audienceFit,
  availableCash,
  calendar,
  developmentCost,
  distress,
  merit,
  openingEstimate,
  physicalCost,
  productionCost,
  stageDurations,
  stageHeld,
  studioReceipts,
  talentAvailable,
  talentCost,
} from './selectors.ts'
export { validateSave } from './validation.ts'

export const initialFunding: Record<Difficulty, number> = {
  Relaxed: 40 * million,
  Standard: 25 * million,
  Executive: 15 * million,
  Sandbox: 250 * million,
}

function initialDemand(seed: number, genre: Genre) {
  return Math.round(43 + roll(seed, 'demand-base', genre) * 37)
}

export function newCareer(options: CareerOptions = {}): GameState {
  const seed = (options.seed ?? Math.floor(Math.random() * 4294967296)) >>> 0
  const difficulty = Object.hasOwn(initialFunding, options.difficulty ?? '')
    ? options.difficulty!
    : 'Standard'
  const openingCash = initialFunding[difficulty]
  return {
    schemaVersion: 1,
    revision: 0,
    seed,
    difficulty,
    studioName: options.studioName?.trim().slice(0, 80) || 'Maverick Pictures',
    executive: options.executive?.trim().slice(0, 80) || 'Studio Executive',
    weekIndex: 0,
    openingCash,
    cash: openingCash,
    debt: 0,
    loanStart: null,
    reputation: 20,
    prestige: 10,
    xp: 0,
    level: 1,
    dp: 0,
    projects: [],
    talent: createTalent(seed).map((person) => ({
      ...person,
      fee: Math.round(person.fee * { Relaxed: 0.85, Standard: 1, Executive: 1.15, Sandbox: 1 }[difficulty]),
    })),
    demand: Object.fromEntries(genres.map((genre) => [genre, initialDemand(seed, genre)])) as Record<
      Genre,
      number
    >,
    rivals: [...rivalsForYear(seed, 0), ...rivalsForYear(seed, 1)],
    journal: [],
    awards: [],
    notices: [
      {
        id: 'welcome',
        week: 0,
        text: 'The studio opens its doors. Three original screenplays are available for development.',
      },
    ],
  }
}

function requireThat(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message)
}
function money(cents: number) {
  return '$' + (cents / 100).toLocaleString('en-US', { maximumFractionDigits: 2 })
}
function afford(s: GameState, cost: number) {
  const gap = cost - availableCash(s)
  requireThat(gap <= 0, 'This commitment needs ' + money(gap) + ' more in available funds.')
}
function notice(s: GameState, text: string) {
  const last = s.notices.at(-1)
  const ordinal = last?.id.startsWith('notice-') ? Number(last.id.split('-')[1]) + 1 : 1
  s.notices.push({ id: 'notice-' + ordinal, week: s.weekIndex, text })
  if (s.notices.length > 120) s.notices.shift()
}
function settle(s: GameState, row: JournalRow) {
  if (row.paid || row.dueWeek > s.weekIndex || s.cash + row.amount < 0) return
  row.paid = true
  s.cash += row.amount
  if (row.category === 'Financing' && row.amount < 0) {
    s.debt += row.amount
    if (s.debt === 0) s.loanStart = null
  }
}
function entry(
  s: GameState,
  id: string,
  category: JournalRow['category'],
  amount: number,
  description: string,
  project: Project | null = null,
  dueWeek = s.weekIndex,
) {
  const row = {
    id,
    week: s.weekIndex,
    dueWeek,
    category,
    projectId: project?.id ?? null,
    amount,
    paid: false,
    description,
  }
  s.journal.push(row)
  settle(s, row)
  if (project && amount < 0) project.spent -= amount
}
function awardXp(s: GameState, amount: number) {
  const formerLevel = s.level
  const formerHundreds = Math.floor(s.xp / 100)
  s.xp += amount
  const thresholds = [0, 150, 350, 600, 900]
  while (thresholds.length < 20)
    thresholds.push(thresholds[thresholds.length - 1] + 350 + (thresholds.length - 5) * 50)
  s.level = thresholds.filter((x) => x <= s.xp).length
  s.dp += Math.floor(s.xp / 100) - formerHundreds + s.level - formerLevel
}
function installment(total: number, index: number, count: number) {
  return Math.floor((total * (index + 1)) / count) - Math.floor((total * index) / count)
}
function payReserved(
  s: GameState,
  p: Project,
  category: 'Production' | 'Stage' | 'Talent',
  amount: number,
  description: string,
) {
  p.committed -= amount
  entry(s, p.id + '-' + category + '-' + s.weekIndex, category, -amount, description, p)
}
function productionWeek(s: GameState, p: Project) {
  if (p.phase === 'Development') {
    if (p.cast.Writer && p.stageWeek < p.stageWeeks && ++p.stageWeek === p.stageWeeks)
      notice(s, p.title + ' has a finished screenplay and can be greenlit.')
    return
  }
  if (p.phase !== 'Pre-production' && p.phase !== 'Filming' && p.phase !== 'Post-production') return
  const durations = stageDurations(p)
  if (p.phase === 'Pre-production' && p.stageWeek === 0) {
    payReserved(s, p, 'Talent', talentCost(s, p), 'Signed writer, director and lead contracts')
    payReserved(s, p, 'Stage', stageCost, 'Soundstage rental')
  }
  const totalWeeks = durations['Pre-production'] + durations.Filming + durations['Post-production']
  const offset =
    p.phase === 'Pre-production'
      ? 0
      : p.phase === 'Filming'
        ? durations['Pre-production']
        : durations['Pre-production'] + durations.Filming
  payReserved(
    s,
    p,
    'Production',
    installment(physicalCost(p), offset + p.stageWeek, totalWeeks),
    p.phase + ' crew and production',
  )
  if (++p.stageWeek < p.stageWeeks) return
  p.phase = p.phase === 'Pre-production' ? 'Filming' : p.phase === 'Filming' ? 'Post-production' : 'Ready'
  p.stageWeek = 0
  p.stageWeeks = p.phase === 'Ready' ? 0 : durations[p.phase]
  notice(
    s,
    p.title +
      (p.phase === 'Ready'
        ? ' has a locked cut. Set its release date.'
        : ' enters ' + p.phase.toLowerCase() + '.'),
  )
}

function openFilm(s: GameState, p: Project) {
  p.releasedAt = s.weekIndex
  p.phase = 'Released'
  const quality =
    merit(s, p) + (roll(s.seed, 'script', p.scriptId === 'original' ? p.id : p.scriptId) - 0.5) * 7
  p.quality = Math.round(clamp(0, 100, quality))
  const appeal = p.genre === 'Drama' ? 89 : 65
  p.critic = Math.round(
    clamp(0, 100, 0.85 * quality + 0.15 * appeal + 14 * (roll(s.seed, 'reviews', p.id, s.weekIndex) - 0.5)),
  )
  p.audience = Math.round(
    clamp(
      0,
      100,
      0.65 * quality +
        0.2 * s.demand[p.genre] +
        0.15 * audienceFit(p.genre, p.targetAudience, p.rating) +
        14 * (roll(s.seed, 'audience', p.id, s.weekIndex) - 0.5),
    ),
  )
  s.reputation = clamp(0, 100, s.reputation + (p.audience >= 62 ? 2 : -1))
  awardXp(s, 100)
  notice(s, p.title + ' opens in theaters.')
}
function ticketDemand(s: GameState, p: Project) {
  const previous = p.boxOffice.at(-1)
  const pressure = s.rivals.filter((r) => r.week === s.weekIndex).length * 0.025
  const retention = clamp(0.25, 0.78, 0.4 + 0.005 * (p.audience! - 50) + 0.025 - pressure)
  const opening = !previous
    ? openingEstimate(s, p, s.weekIndex) * (0.8 + roll(s.seed, 'opening', p.id, s.weekIndex) * 0.4)
    : 0
  const domesticTickets = previous
    ? Math.round((previous.domestic / 1200) * retention)
    : Math.round((opening * 0.45) / 1200)
  const internationalTickets = previous
    ? Math.round((previous.international / 800) * retention)
    : Math.round((opening * 0.55) / 800)
  return {
    p,
    openingDomestic: previous ? 0 : domesticTickets,
    openingInternational: previous ? 0 : internationalTickets,
    domestic: previous ? domesticTickets : Math.round(domesticTickets * 1.55),
    international: previous ? internationalTickets : Math.round(internationalTickets * 1.55),
  }
}

// Allocate whole admissions using largest remainders, with stable slate order for exact ties.
function allocateTickets(requested: number[], capacity: number): number[] {
  const total = requested.reduce((sum, n) => sum + n, 0)
  if (total <= capacity) return requested
  const quotas = requested.map((n) => (n * capacity) / total)
  const allocations = quotas.map(Math.floor)
  const remainderOrder = quotas
    .map((q, i) => ({ i, remainder: q - allocations[i] }))
    .sort((a, b) => b.remainder - a.remainder || a.i - b.i)
  const seatsLeft = capacity - allocations.reduce((sum, n) => sum + n, 0)
  for (let i = 0; i < seatsLeft; i++) allocations[remainderOrder[i].i]++
  return allocations
}
function recordBoxOffice(
  s: GameState,
  proposal: ReturnType<typeof ticketDemand>,
  domesticTickets: number,
  internationalTickets: number,
) {
  const { p } = proposal
  if (!p.boxOffice.length) {
    const openingDomestic = Math.round(
      (proposal.openingDomestic * domesticTickets) / Math.max(1, proposal.domestic),
    )
    const openingInternational = Math.round(
      (proposal.openingInternational * internationalTickets) / Math.max(1, proposal.international),
    )
    p.opening = openingDomestic * 1200 + openingInternational * 800
  }
  const domestic = domesticTickets * 1200
  const international = internationalTickets * 800
  const receipts = studioReceipts(domestic, international)
  p.boxOffice.push({ week: s.weekIndex, domestic, international, receipts })
  p.gross += domestic + international
  p.receipts += receipts
  entry(
    s,
    p.id + '-theatrical-' + s.weekIndex,
    'Theatrical',
    receipts,
    'Distributor remittance · theatrical week ' + p.boxOffice.length,
    p,
    s.weekIndex + 2,
  )
  const first = p.boxOffice[0]
  if (
    p.boxOffice.length >= 16 ||
    (p.boxOffice.length >= 6 && domestic + international < 0.02 * (first.domestic + first.international))
  ) {
    p.closedAt = s.weekIndex
    p.phase = 'Catalog'
    if (p.receipts > p.spent) awardXp(s, 50)
    notice(s, p.title + ' finished its theatrical run and entered your library.')
  }
}
function theatricalWeek(s: GameState) {
  const releases = s.projects.filter((p) => p.phase === 'Released').map((p) => ticketDemand(s, p))
  if (!releases.length) return
  const rivalShare = Math.min(0.35, s.rivals.filter((r) => r.week === s.weekIndex).length * 0.1)
  const domestic = allocateTickets(
    releases.map((r) => r.domestic),
    Math.round(18_000_000 * (1 - rivalShare)),
  )
  const international = allocateTickets(
    releases.map((r) => r.international),
    Math.round(35_000_000 * (1 - rivalShare)),
  )
  releases.forEach((proposal, i) => recordBoxOffice(s, proposal, domestic[i], international[i]))
}
function libraryWeek(s: GameState, p: Project) {
  const elapsed = s.weekIndex - p.closedAt!
  if (elapsed <= 0 || elapsed % 13 || elapsed > 12 * 13) return
  const quarter = elapsed / 13
  const amount = Math.round(p.receipts * 0.02 * 0.7 ** (quarter - 1))
  p.library += amount
  entry(s, p.id + '-library-' + quarter, 'Library', amount, 'Library licensing · quarter ' + quarter, p)
}
function marketWeek(s: GameState) {
  if (s.weekIndex % 52 === 0) s.rivals.push(...rivalsForYear(s.seed, Math.floor(s.weekIndex / 52) + 1))
  for (const genre of genres) {
    const noise = roll(s.seed, 'demand-week', genre, s.weekIndex) - 0.5
    const baseline = initialDemand(s.seed, genre)
    const seasonal = Math.cos((s.weekIndex / 52) * Math.PI * 2 + genres.indexOf(genre)) * 4
    if (s.weekIndex % 13 === 0)
      s.demand[genre] = Math.round(
        clamp(18, 95, s.demand[genre] * 0.72 + baseline * 0.28 + seasonal + noise * 8),
      )
    else
      s.demand[genre] = Math.round(
        clamp(18, 95, s.demand[genre] + 2.6 * noise + (baseline - s.demand[genre]) * 0.04),
      )
  }
  for (const r of s.rivals)
    if (r.week === s.weekIndex) {
      r.gross = Math.round((5 + 58 * roll(s.seed, 'rival-run', r.id)) * million)
      notice(s, r.studio + ' releases ' + r.title + '.')
    }
}
function annualAwards(s: GameState) {
  const date = calendar(s.weekIndex)
  if (date.week !== 9 || date.year === 2025) return
  const priorYear = date.year - 1
  const films = s.projects
    .filter((p) => p.releasedAt !== null && calendar(p.releasedAt).year === priorYear)
    .map((p) => ({
      id: p.id,
      title: p.title,
      studio: s.studioName,
      projectId: p.id as string | null,
      merit: 0.5 * p.critic! + 0.3 * p.quality! + 0.2 * p.audience!,
    }))
  for (const r of s.rivals)
    if (calendar(r.week).year === priorYear)
      films.push({ id: r.id, title: r.title, studio: r.studio, projectId: null, merit: r.score })
  const winner = films
    .map((f) => ({ ...f, score: f.merit + roll(s.seed, 'jury', f.id, s.weekIndex) * 12 - 6 }))
    .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id))[0]
  if (!winner) return
  s.awards.push({
    year: priorYear,
    category: 'Best Picture',
    title: winner.title,
    studio: winner.studio,
    projectId: winner.projectId,
  })
  if (winner.projectId) {
    awardXp(s, 20)
    s.prestige = Math.min(100, s.prestige + 5)
  }
  notice(s, winner.title + ' wins the ' + priorYear + ' Silver Laurel for Best Picture.')
}
function advance(s: GameState) {
  requireThat(!distress(s), 'Resolve the overdue studio payment in Finance before advancing.')
  s.weekIndex++
  for (const row of s.journal) if (!row.paid) settle(s, row)
  marketWeek(s)
  for (const p of s.projects) {
    productionWeek(s, p)
    if (p.phase === 'Ready' && p.releaseWeek === s.weekIndex) openFilm(s, p)
    if (p.phase === 'Catalog') libraryWeek(s, p)
  }
  theatricalWeek(s)
  if (s.debt > 0) {
    const interest = Math.round((s.debt * 0.08) / 52)
    entry(s, 'interest-' + s.weekIndex, 'Interest', -interest, 'Credit facility interest')
    const installment = Math.min(s.debt, Math.ceil(creditLimit / 104))
    entry(s, 'principal-' + s.weekIndex, 'Financing', -installment, 'Credit facility principal')
  }
  entry(s, 'overhead-' + s.weekIndex, 'Overhead', -weeklyOverhead, 'Leased office and studio overhead')
  annualAwards(s)
  if (distress(s)) notice(s, 'Studio cash is short. Resolve the overdue payment in Finance.')
  return 'Advanced to ' + calendar(s.weekIndex).label + '.'
}
function takeAction(s: GameState, c: Command): string {
  if (c.type === 'ADVANCE_WEEK') return advance(s)
  if (c.type === 'DRAW_LOAN') {
    requireThat(s.debt === 0, 'Repay the current credit facility before drawing another.')
    s.debt = creditLimit
    s.loanStart = s.weekIndex
    entry(s, 'loan-' + s.revision, 'Financing', creditLimit, '104-week credit facility at 8% annual interest')
    for (const row of s.journal) if (!row.paid) settle(s, row)
    return 'Drew a $3M credit facility at 8% annual interest over 104 weeks.'
  }
  if (c.type === 'RESTRUCTURE') {
    const overdue = distress(s)
    requireThat(overdue > 0, 'Emergency equity is available when studio payments are overdue.')
    entry(s, 'equity-' + s.revision, 'Financing', overdue + million, 'Emergency equity investment')
    s.reputation = Math.max(0, s.reputation - 6)
    for (const row of s.journal) if (!row.paid) settle(s, row)
    return 'Emergency equity covered overdue bills and added $1M in working capital. Reputation fell by up to 6.'
  }
  requireThat(!distress(s), 'Resolve the overdue studio payment in Finance first.')
  if (c.type === 'CREATE_PROJECT') {
    const source = scripts.find((script) => script.id === c.scriptId)
    requireThat(source || c.scriptId === 'original', 'Choose a valid screenplay.')
    requireThat(
      !source || !s.projects.some((p) => p.scriptId === source.id),
      'This screenplay is already on your slate.',
    )
    const title = (c.title ?? source?.title ?? '').trim()
    const logline = (c.logline ?? source?.logline ?? '').trim()
    const genre = c.genre ?? source?.genre ?? 'Drama'
    const budget = c.budget ?? source?.budget ?? 3 * million
    requireThat(title.length > 0 && title.length <= 80, 'Enter a title between 1 and 80 characters.')
    requireThat(logline.length <= 400, 'Keep the logline under 401 characters.')
    requireThat(genres.includes(genre), 'Choose a recognized genre.')
    requireThat(
      Number.isSafeInteger(budget) && budget >= million && budget <= 250 * million,
      'Choose a production budget from $1M to $250M.',
    )
    requireThat(!c.rating || ['G', 'PG', 'PG-13', 'R'].includes(c.rating), 'Choose a valid rating.')
    requireThat(
      !c.targetAudience || ['Mainstream', 'Families', 'Genre fans', 'Prestige'].includes(c.targetAudience),
      'Choose a listed audience.',
    )
    s.projects.push({
      id: 'film-' + (s.projects.length + 1),
      scriptId: c.scriptId,
      title,
      logline,
      genre,
      budget,
      rating: c.rating ?? 'PG-13',
      targetAudience: c.targetAudience ?? 'Mainstream',
      phase: 'Draft',
      stageWeek: 0,
      stageWeeks: 0,
      createdWeek: s.weekIndex,
      cast: {},
      stageBooked: false,
      campaign: null,
      releaseWeek: null,
      releasedAt: null,
      closedAt: null,
      spent: 0,
      committed: 0,
      gross: 0,
      opening: 0,
      receipts: 0,
      library: 0,
      critic: null,
      audience: null,
      quality: null,
      boxOffice: [],
    })
    return title + ' added to the slate as a free draft.'
  }
  requireThat('projectId' in c, 'Choose a valid studio action.')
  const p = s.projects.find((p) => p.id === c.projectId)
  requireThat(p, 'Choose an existing project.')
  const early = p.phase === 'Draft' || p.phase === 'Development'
  switch (c.type) {
    case 'SET_BUDGET':
      requireThat(early || p.phase === 'Shelved', 'The production budget is locked at greenlight.')
      requireThat(
        Number.isSafeInteger(c.budget) && c.budget >= million && c.budget <= 250 * million,
        'Choose a production budget from $1M to $250M.',
      )
      requireThat(
        c.budget >= p.spent + p.committed,
        'The revised budget must cover spending and signed commitments of ' +
          money(p.spent + p.committed) +
          '.',
      )
      p.budget = c.budget
      return 'Production budget revised to ' + money(c.budget) + '.'
    case 'RENAME_PROJECT': {
      requireThat(p.releasedAt === null, 'A released title is locked.')
      const title = c.title.trim()
      requireThat(title.length > 0 && title.length <= 80, 'Enter a title between 1 and 80 characters.')
      p.title = title
      return 'Project renamed to ' + title + '.'
    }
    case 'SHELVE': {
      requireThat(early, 'Shelve a project before greenlighting it.')
      const termination = Math.round(p.committed * 0.1)
      if (termination)
        entry(
          s,
          p.id + '-termination-' + s.revision,
          'Termination',
          -termination,
          'Contract termination fees',
          p,
        )
      p.committed = 0
      p.cast = {}
      p.stageBooked = false
      p.phase = 'Shelved'
      p.stageWeek = 0
      p.stageWeeks = 0
      return p.title + ' shelved. Contracts released for ' + money(termination) + '.'
    }
    case 'DEVELOP':
      requireThat(
        p.phase === 'Draft' || p.phase === 'Shelved',
        'Only a draft or shelved project can enter development.',
      )
      requireThat(
        !s.projects.some((other) => other.phase === 'Development'),
        'Your development office is occupied. Greenlight the screenplay in development first.',
      )
      requireThat(
        !s.projects.some((other) => other.id !== p.id && other.phase === 'Draft' && other.stageBooked),
        'Another draft has reserved your stage. Develop that screenplay first.',
      )
      if (!s.journal.some((r) => r.projectId === p.id && r.category === 'Development')) {
        afford(s, developmentCost(p))
        entry(s, p.id + '-development', 'Development', -developmentCost(p), 'Screenplay development', p)
      }
      p.phase = 'Development'
      p.stageWeeks = stageDurations(p).Development
      return p.title + ' entered development. A signed writer completes the screenplay in four weeks.'
    case 'CAST': {
      requireThat(early, 'Sign talent before greenlighting.')
      const t = s.talent.find((t) => t.id === c.talentId)
      requireThat(t, 'Choose an existing talent profile.')
      requireThat(!p.cast[t.role], 'A ' + t.role.toLowerCase() + ' is already signed to this film.')
      requireThat(talentAvailable(s, t, p.id), t.name + ' is currently unavailable.')
      afford(s, t.fee)
      p.cast[t.role] = t.id
      p.committed += t.fee
      return (
        t.name +
        ' signed as ' +
        (t.role === 'Actor' ? 'lead' : t.role.toLowerCase()) +
        ' for ' +
        money(t.fee) +
        '.'
      )
    }
    case 'BOOK_STAGE':
      requireThat(early, 'Reserve a soundstage before greenlighting.')
      requireThat(!p.stageBooked, 'A soundstage is already booked for this project.')
      requireThat(
        !s.projects.some((other) => other.id !== p.id && stageHeld(other)),
        'The rental stage is booked. Wait until the other film completes photography.',
      )
      requireThat(
        !s.projects.some((other) => other.id !== p.id && other.phase === 'Development'),
        'Reserve this stage after the screenplay occupying your development office has finished photography.',
      )
      afford(s, stageCost)
      p.stageBooked = true
      p.committed += stageCost
      return 'Reserved the soundstage for ' + money(stageCost) + '.'
    case 'GREENLIGHT': {
      requireThat(
        p.phase === 'Development' && p.stageWeek >= p.stageWeeks,
        'Complete screenplay development before greenlighting.',
      )
      requireThat(
        roles.every((role) => p.cast[role]),
        'Sign a writer, director and lead actor before greenlighting.',
      )
      requireThat(p.stageBooked, 'Reserve the rental soundstage before greenlighting.')
      const estimate = productionCost(s, p)
      const requiredBudget = (estimate - physicalCost(p)) * 2
      requireThat(
        estimate <= p.budget,
        'Signed costs exceed this plan. Raise the production budget to at least ' +
          money(requiredBudget) +
          ' in project Finance.',
      )
      afford(s, physicalCost(p) + campaignCosts.Grassroots)
      p.committed += physicalCost(p)
      p.phase = 'Pre-production'
      p.stageWeek = 0
      p.stageWeeks = stageDurations(p)['Pre-production']
      return p.title + ' is greenlit. Estimated production cost is ' + money(estimate) + '.'
    }
    case 'CAMPAIGN':
      requireThat(
        !early && p.phase !== 'Shelved' && p.releasedAt === null,
        'Launch a campaign after greenlight and before release.',
      )
      requireThat(!p.campaign, 'A campaign is already funded.')
      requireThat(Object.hasOwn(campaignCosts, c.campaign), 'Choose a valid campaign tier.')
      afford(s, campaignCosts[c.campaign])
      entry(s, p.id + '-marketing', 'Marketing', -campaignCosts[c.campaign], c.campaign + ' campaign', p)
      p.campaign = c.campaign
      return c.campaign + ' campaign launched for ' + money(campaignCosts[c.campaign]) + '.'
    case 'SCHEDULE':
      requireThat(p.phase === 'Ready', 'Finish post-production before scheduling release.')
      requireThat(p.campaign, 'Fund a campaign before booking distribution.')
      requireThat(
        Number.isSafeInteger(c.week) && c.week > s.weekIndex && c.week <= s.weekIndex + 520,
        'Choose a future week within the next ten years.',
      )
      requireThat(c.week !== p.releaseWeek, 'This release week is already booked.')
      p.releaseWeek = c.week
      return p.title + ' is booked for ' + calendar(c.week).label + '.'
  }
}

export function applyCommand(state: GameState, command: Command): CommandResult {
  try {
    const next: GameState = structuredClone(state)
    const message = takeAction(next, command)
    next.revision++
    if (command.type !== 'ADVANCE_WEEK') notice(next, message)
    return { ok: true, state: next, message }
  } catch (error) {
    return {
      ok: false,
      state,
      message: error instanceof Error ? error.message : 'The studio could not complete that action.',
    }
  }
}
