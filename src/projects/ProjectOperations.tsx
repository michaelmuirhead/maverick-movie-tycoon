import { useState } from 'react'
import {
  CalendarDays,
  Check,
  Circle,
  Clapperboard,
  Coins,
  FileText,
  Film,
  Gauge,
  Layers,
  Megaphone,
  Monitor,
  ScrollText,
  Ticket,
  UserRound,
  Users,
  Wallet,
} from 'lucide-react'
import {
  availableCash,
  calendar,
  campaignCosts,
  competition,
  developmentCost,
  forecast,
  incurredFilmCosts,
  productionCost,
  projectProfit,
  projectProgress,
  stageCost,
  talentAvailable,
} from '../sim/index'
import type { Campaign, Command, GameState, Project, Role } from '../sim/index'
import { physicalCost, stageDurations, stageHeld, talentCost } from '../sim/selectors'
import { amount, Metric, Panel, Progress, Timeline } from './project-ui'

export const roles: Role[] = ['Writer', 'Director', 'Actor']
export const roleName = (role: Role) => (role === 'Actor' ? 'Lead actor' : role)
export type DetailTab = 'Overview' | 'Production' | 'Casting' | 'Marketing' | 'Finance'
export interface Confirmation {
  title: string
  description: string
  cost?: string
  button: string
  command: Command
}
export interface OperationsProps {
  state: GameState
  project: Project
  confirm: (confirmation: Confirmation) => void
  select: (tab: DetailTab) => void
  act: (command: Command) => boolean
  openFinance: () => void
  navigate: (path: string) => void
}
const labels = ['Script', 'Pre-prod', 'Filming', 'Post', 'Release']
const stages = ['Development', 'Pre-production', 'Filming', 'Post-production', 'Ready']
export const isEarly = (p: Project) => p.phase === 'Draft' || p.phase === 'Development'

export function Milestones({ project: p }: { project: Project }) {
  const stage = p.releasedAt !== null ? stages.length : stages.indexOf(p.phase)
  const percent = projectProgress(p)
  return (
    <Panel title="Production milestones" icon={<Layers />}>
      <div className="project-stack">
        <Timeline labels={labels} index={stage} />
        <div>
          <div className="project-row project-muted" style={{ marginBottom: 6 }}>
            <span>Overall completion</span>
            <strong>{percent}%</strong>
          </div>
          <Progress value={percent} label="Overall production completion" />
        </div>
      </div>
    </Panel>
  )
}

export function Team({ state, project, select, showLink = true }: OperationsProps & { showLink?: boolean }) {
  const icons = { Writer: FileText, Director: Clapperboard, Actor: UserRound }
  return (
    <Panel
      title="Creative team"
      icon={<Users />}
      extra={
        showLink && (
          <button className="project-text-btn" onClick={() => select('Casting')}>
            View casting
          </button>
        )
      }
    >
      <div className="project-role-list">
        {roles.map((role) => {
          const member = state.talent.find((t) => t.id === project.cast[role])
          const Icon = icons[role]
          return (
            <div className="project-role" key={role}>
              <Icon size={18} />
              <small>{roleName(role)}</small>
              <strong>{member?.name ?? 'Unfilled'}</strong>
            </div>
          )
        })}
      </div>
    </Panel>
  )
}

function beginDevelopment({ state, project: p, confirm }: OperationsProps) {
  const funded = state.journal.some((r) => r.projectId === p.id && r.category === 'Development')
  confirm({
    title: 'Authorize development',
    description: funded
      ? 'The existing development payment is credited in full. Sign a writer to complete the screenplay in four weekly turns.'
      : 'Pay for screenplay development now. A signed writer completes the screenplay in four weekly turns.',
    cost: amount(funded ? 0 : developmentCost(p), true),
    button: p.phase === 'Shelved' ? 'Resume development' : 'Start development',
    command: { type: 'DEVELOP', projectId: p.id },
  })
}
function reserveStage({ project: p, confirm }: OperationsProps) {
  confirm({
    title: 'Reserve the soundstage',
    description:
      'Hold the rental stage through principal photography. The studio pays the reservation in the first week of pre-production.',
    cost: amount(stageCost, true),
    button: 'Reserve soundstage',
    command: { type: 'BOOK_STAGE', projectId: p.id },
  })
}
function greenlight({ project: p, confirm }: OperationsProps) {
  confirm({
    title: 'Greenlight production',
    description:
      'Commit the physical production budget and begin pre-production. Signed talent and stage fees are already reserved. Keep at least ' +
      amount(campaignCosts.Grassroots) +
      ' available for a release campaign.',
    cost: amount(physicalCost(p), true),
    button: 'Greenlight film',
    command: { type: 'GREENLIGHT', projectId: p.id },
  })
}

export function projectNextStep(props: OperationsProps) {
  const { state, project: p, select, act, openFinance, navigate } = props
  const devOccupied = state.projects.find(
    (other) =>
      other.id !== p.id && (other.phase === 'Development' || (other.phase === 'Draft' && other.stageBooked)),
  )
  const otherStage = state.projects.find((other) => other.id !== p.id && stageHeld(other))
  let title: string, help: string, action: string
  let run: () => void
  if (p.phase === 'Draft' || p.phase === 'Shelved') {
    title = devOccupied
      ? 'Development capacity reserved'
      : p.phase === 'Shelved'
        ? 'Resume this screenplay'
        : 'Authorize script development'
    help = devOccupied
      ? devOccupied.title + ' has priority. Greenlight or shelve that project to free capacity.'
      : p.phase === 'Shelved'
        ? 'Reopen this project and sign a writer for four weeks of development. Prior screenplay payments carry forward.'
        : `Start the screenplay for ${amount(developmentCost(p))}. A writer is required for weekly progress.`
    action = devOccupied
      ? 'View ' + devOccupied.title
      : p.phase === 'Shelved'
        ? 'Resume development'
        : 'Start development'
    run = devOccupied ? () => navigate('/projects/' + devOccupied.id) : () => beginDevelopment(props)
  } else if (p.phase === 'Development' && !p.cast.Writer) {
    title = 'Your screenplay needs a writer'
    help = 'Sign a writer so the screenplay can progress on the next turn.'
    action = 'Cast a writer'
    run = () => select('Casting')
  } else if (p.phase === 'Development' && p.stageWeek === p.stageWeeks && roles.some((r) => !p.cast[r])) {
    title = 'Assemble your creative team'
    help = 'Sign a director and lead actor before greenlighting production.'
    action = 'View casting'
    run = () => select('Casting')
  } else if (p.phase === 'Development' && p.stageWeek === p.stageWeeks && !p.stageBooked) {
    title = otherStage ? 'Waiting for the soundstage' : 'Reserve production capacity'
    help = otherStage
      ? `${otherStage.title} holds the stage through photography.`
      : `Reserve the rental stage for ${amount(stageCost)} to clear the last greenlight requirement.`
    action = otherStage ? 'View ' + otherStage.title : 'Reserve soundstage'
    run = otherStage ? () => navigate('/projects/' + otherStage.id) : () => reserveStage(props)
  } else if (p.phase === 'Development' && p.stageWeek === p.stageWeeks && productionCost(state, p) > p.budget) {
    const required = (productionCost(state, p) - physicalCost(p)) * 2
    title = 'Revise the production budget'
    help =
      'Signed costs exceed the current plan. Raise the production budget to at least ' +
      amount(required, true) +
      ' to greenlight.'
    action = 'Review project finance'
    run = () => select('Finance')
  } else if (p.phase === 'Development' && p.stageWeek === p.stageWeeks) {
    title = 'Ready for greenlight'
    help = `Your script, team and stage are ready. Greenlight commits ${amount(physicalCost(p))} to make the film.`
    action = 'Greenlight film'
    run = () => greenlight(props)
  } else if (p.phase === 'Ready' && !p.campaign) {
    title = 'Launch your campaign'
    help = 'The final cut is locked. Fund a marketing campaign to book a release date.'
    action = 'Plan campaign'
    run = () => select('Marketing')
  } else if (p.phase === 'Ready' && p.releaseWeek === null) {
    title = 'Book a theatrical opening'
    help = 'Compare competition and choose a future release week.'
    action = 'Schedule release'
    run = () => select('Marketing')
  } else if (p.phase === 'Catalog') {
    title = 'The theatrical run is complete'
    help = 'Review this film’s studio contribution and library income in Finance.'
    action = 'Project finance'
    run = () => select('Finance')
  } else {
    title =
      p.phase === 'Released'
        ? 'In theaters'
        : p.phase === 'Ready'
          ? 'Opening booked'
          : 'Continue ' + p.phase.toLowerCase()
    help =
      p.phase === 'Ready'
        ? `Your film opens ${calendar(p.releaseWeek!).label}.`
        : p.phase === 'Released'
          ? 'Advance the studio week for the next theatrical statement.'
          : `${p.stageWeeks - p.stageWeek} ${p.stageWeeks - p.stageWeek === 1 ? 'week remains' : 'weeks remain'} in this phase. Advancing moves the entire studio forward.`
    action = 'Advance 1 week'
    run = () => {
      act({ type: 'ADVANCE_WEEK' })
    }
  }
  const hasOverdue = state.journal.some((r) => !r.paid && r.amount < 0 && r.dueWeek <= state.weekIndex)
  if (hasOverdue) {
    title = 'A studio payment is overdue'
    help = 'Resolve the overdue payment in studio finance to continue.'
    action = 'Open studio finance'
    run = openFinance
  }
  return { title, help, action, run }
}

export function NextStep(props: OperationsProps) {
  const { title, help, action, run } = projectNextStep(props)
  return (
    <div className="project-call">
      <div>
        <strong>{title}</strong>
        <p>{help}</p>
      </div>
      <button className="project-btn primary" onClick={run}>
        {action}
      </button>
    </div>
  )
}

export function Production(props: OperationsProps) {
  const { state, project: p, select, confirm } = props
  const durations = stageDurations(p)
  const schedule = Object.entries(durations)
  const currentStage = schedule.findIndex(([phase]) => phase === p.phase)
  const estimatedReady =
    currentStage < 0
      ? null
      : state.weekIndex +
        schedule.slice(currentStage).reduce((weeks, [, duration]) => weeks + duration, 0) -
        p.stageWeek
  const otherStage = state.projects.find((o) => o.id !== p.id && stageHeld(o))
  const checks = [
    {
      label: 'Screenplay complete',
      done:
        !['Draft', 'Shelved'].includes(p.phase) && (p.phase !== 'Development' || p.stageWeek >= p.stageWeeks),
    },
    ...roles.map((r) => ({ label: roleName(r) + ' signed', done: Boolean(p.cast[r]) })),
    { label: 'Soundstage reserved', done: p.stageBooked },
  ]
  return (
    <div className="project-tab-area">
      <NextStep {...props} />
      <Milestones project={p} />
      <div className="project-columns">
        <Panel title="Production schedule" icon={<CalendarDays />}>
          <dl className="project-terms">
            {schedule.map(([stage, duration]) => (
              <div key={stage}>
                <dt>{stage}</dt>
                <dd>{p.phase === stage ? `${p.stageWeek} / ${duration} weeks` : `${duration} weeks`}</dd>
              </div>
            ))}
            {estimatedReady !== null && (
              <div>
                <dt>Earliest locked cut</dt>
                <dd>{calendar(estimatedReady).label}</dd>
              </div>
            )}
            <div>
              <dt>Release booking</dt>
              <dd>{p.releaseWeek === null ? 'Unscheduled' : calendar(p.releaseWeek).label}</dd>
            </div>
          </dl>
          {estimatedReady !== null && (
            <p className="project-muted" style={{ marginTop: 12 }}>
              The estimate assumes uninterrupted work and greenlight as soon as the screenplay is complete.
            </p>
          )}
        </Panel>
        <Panel title="Greenlight requirements" icon={<Clapperboard />}>
          <div className="project-stack">
            {checks.map((c) => (
              <div key={c.label} className={'project-task' + (c.done ? ' complete' : '')}>
                {c.done ? <Check size={16} /> : <Circle size={15} />}
                <span>{c.label}</span>
              </div>
            ))}
            {isEarly(p) && (
              <>
                {roles.some((r) => !p.cast[r]) && (
                  <button className="project-text-btn" onClick={() => select('Casting')}>
                    Fill an open role
                  </button>
                )}
                {!p.stageBooked &&
                  (otherStage ? (
                    <p className="project-muted">
                      The soundstage is booked by {otherStage.title} through filming.
                    </p>
                  ) : (
                    <button className="project-btn" onClick={() => reserveStage(props)}>
                      Reserve stage · {amount(stageCost)}
                    </button>
                  ))}
              </>
            )}
          </div>
        </Panel>
      </div>
      {isEarly(p) && (
        <Panel title="Shelve project" icon={<Film />}>
          <div className="project-stack">
            <p className="project-muted">
              Pause development and release the stage and signed team. Contract termination costs 10% of
              reserved fees. The prior development payment carries forward if you resume.
            </p>
            <button
              className="project-btn"
              onClick={() =>
                confirm({
                  title: 'Shelve ' + p.title,
                  description:
                    'Release the stage and every signed contract. The screenplay will restart when resumed. Any prior development payment is credited.',
                  cost: amount(Math.round(p.committed * 0.1), true),
                  button: 'Shelve project',
                  command: { type: 'SHELVE', projectId: p.id },
                })
              }
            >
              Shelve project
            </button>
          </div>
        </Panel>
      )}
    </div>
  )
}

export function Casting(props: OperationsProps) {
  const { state, project: p, confirm } = props
  const [role, setRole] = useState<Role>(roles.find((r) => !p.cast[r]) ?? 'Writer')
  const [sort, setSort] = useState('fee')
  const signed = state.talent.find((t) => t.id === p.cast[role])
  const candidates = state.talent
    .filter((t) => t.role === role)
    .sort((a, b) => {
      const availability = Number(talentAvailable(state, b, p.id)) - Number(talentAvailable(state, a, p.id))
      return (
        availability ||
        (sort === 'fee' ? a.fee - b.fee : sort === 'craft' ? b.craft - a.craft : b.starPower - a.starPower) ||
        a.name.localeCompare(b.name)
      )
    })
  return (
    <div className="project-tab-area">
      <Team {...props} showLink={false} />
      <Panel title="Talent contracts" icon={<ScrollText />}>
        <div className="project-stack">
          <div className="project-toolbar" style={{ padding: '0 0 10px', background: 'transparent' }}>
            <div className="project-switches" aria-label="Casting role">
              {roles.map((r) => (
                <button key={r} onClick={() => setRole(r)} aria-pressed={r === role}>
                  {roleName(r)}
                </button>
              ))}
            </div>
            {!signed && (
              <label className="project-field">
                Sort talent
                <select value={sort} onChange={(e) => setSort(e.target.value)}>
                  <option value="fee">Lowest fee</option>
                  <option value="craft">Highest craft</option>
                  <option value="star">Highest star power</option>
                </select>
              </label>
            )}
          </div>
          {signed ? (
            <div className="project-guide">
              <Check />
              <span>
                <strong>{signed.name}</strong> is signed as {roleName(role).toLowerCase()} for{' '}
                {amount(signed.fee)}. Craft {signed.craft}/100 · Star power {signed.starPower}/100 ·{' '}
                {signed.genre} specialist.
              </span>
            </div>
          ) : (
            <>
              {p.phase === 'Shelved' ? (
                <p className="project-guide">Resume development to sign new contracts.</p>
              ) : (
                <p className="project-muted">
                  A contract reserves the fee today and pays during the first week of pre-production. Talent
                  stays exclusive through filming.
                </p>
              )}
              <div>
                {candidates.map((t) => {
                  const available = talentAvailable(state, t, p.id)
                  return (
                    <div key={t.id} className="project-talent-line">
                      <div>
                        <strong>{t.name}</strong>
                        <small>
                          {t.genre} · Craft {t.craft} · Star power {t.starPower}
                          {!available &&
                            (t.availableFrom > state.weekIndex
                              ? ' · Available ' + calendar(t.availableFrom).label
                              : ' · Booked on another film')}
                        </small>
                      </div>
                      <button
                        className="project-btn"
                        disabled={!isEarly(p) || !available}
                        aria-label={'Sign ' + t.name + ' for ' + amount(t.fee)}
                        onClick={() =>
                          confirm({
                            title: 'Sign ' + t.name,
                            description:
                              'Reserve the ' +
                              roleName(role).toLowerCase() +
                              ' contract for ' +
                              p.title +
                              '. Signing fills the role immediately. The fee is paid on the first turn of pre-production.',
                            cost: amount(t.fee, true),
                            button: 'Sign contract',
                            command: { type: 'CAST', projectId: p.id, talentId: t.id },
                          })
                        }
                      >
                        {available ? 'Sign' : 'Unavailable'} · {amount(t.fee)}
                      </button>
                    </div>
                  )
                })}
              </div>
            </>
          )}
        </div>
      </Panel>
    </div>
  )
}

const tiers: Campaign[] = ['Grassroots', 'Spotlight', 'Blockbuster']
const tierDescription: Record<Campaign, string> = {
  Grassroots: 'A focused campaign with the lowest upfront cost.',
  Spotlight: 'A broader campaign with a stronger opening forecast.',
  Blockbuster: 'The widest campaign reach and highest upfront spend.',
}
export function Marketing({ state, project: p, confirm }: OperationsProps) {
  const [tier, setTier] = useState<Campaign>(p.campaign ?? 'Grassroots')
  const [offset, setOffset] = useState(
    String(p.releaseWeek === null ? 1 : Math.max(1, p.releaseWeek - state.weekIndex)),
  )
  const room = availableCash(state)
  const week = state.weekIndex + Number(offset)
  const validWeek = Number.isInteger(Number(offset)) && Number(offset) >= 1 && Number(offset) <= 520
  const near = validWeek
    ? state.rivals.filter((r) => Math.abs(r.week - week) <= 1).sort((a, b) => a.week - b.week)
    : []
  const beforeGreenlight = isEarly(p) || p.phase === 'Shelved'
  const preview =
    validWeek && p.releasedAt === null
      ? forecast(state, { ...p, releaseWeek: week, campaign: p.campaign ?? tier })
      : null
  return (
    <div className="project-columns">
      <Panel title="Marketing campaign" icon={<Megaphone />}>
        <div className="project-stack">
          {p.campaign ? (
            <>
              <span className="project-task complete">
                <Check size={17} />
                {p.campaign} campaign funded
              </span>
              <dl className="project-terms">
                <div>
                  <dt>Campaign investment</dt>
                  <dd>{amount(campaignCosts[p.campaign])}</dd>
                </div>
              </dl>
              <p className="project-muted">{tierDescription[p.campaign]}</p>
            </>
          ) : (
            <>
              <p className="project-muted">
                {beforeGreenlight
                  ? 'Choose and fund one campaign once the film is greenlit.'
                  : 'Choose one campaign to fund. Its reach affects the opening-weekend forecast.'}
              </p>
              {tiers.map((c) => (
                <label key={c} className={'project-choice' + (tier === c ? ' chosen' : '')}>
                  <input
                    type="radio"
                    name="project-campaign"
                    value={c}
                    checked={tier === c}
                    disabled={beforeGreenlight}
                    onChange={() => setTier(c)}
                  />
                  <span>
                    <strong>
                      {c} · {amount(campaignCosts[c])}
                    </strong>
                    <small>{tierDescription[c]}</small>
                  </span>
                </label>
              ))}
              {!beforeGreenlight && (
                <>
                  <button
                    className="project-btn primary"
                    disabled={room < campaignCosts[tier]}
                    onClick={() =>
                      confirm({
                        title: 'Fund ' + tier.toLowerCase() + ' campaign',
                        description:
                          'Pay for this one-time campaign now. Marketing is charged separately from the production budget.',
                        cost: amount(campaignCosts[tier], true),
                        button: 'Fund campaign',
                        command: { type: 'CAMPAIGN', projectId: p.id, campaign: tier },
                      })
                    }
                  >
                    Fund campaign · {amount(campaignCosts[tier])}
                  </button>
                  {room < campaignCosts[tier] && (
                    <p className="project-muted">
                      Additional funds required: {amount(campaignCosts[tier] - room)}.
                    </p>
                  )}
                </>
              )}
            </>
          )}
        </div>
      </Panel>
      <Panel title="Theatrical distribution" icon={<Ticket />}>
        <div className="project-stack">
          {p.releasedAt !== null ? (
            <dl className="project-terms">
              <div>
                <dt>Opened</dt>
                <dd>{calendar(p.releasedAt).label}</dd>
              </div>
              <div>
                <dt>Theatrical run</dt>
                <dd>{p.closedAt === null ? 'In theaters' : 'Closed ' + calendar(p.closedAt).label}</dd>
              </div>
            </dl>
          ) : (
            <>
              <p className="project-muted">
                {p.phase !== 'Ready'
                  ? 'The release calendar opens once post-production is complete. Explore competing releases while you plan.'
                  : 'Choose an opening week. You can reschedule until your film opens.'}
              </p>
              {p.releaseWeek !== null && (
                <span className="project-task complete">
                  <Check size={17} />
                  Booked for {calendar(p.releaseWeek).label}
                </span>
              )}
              <label className="project-field">
                Weeks from now
                <input
                  type="number"
                  min={1}
                  max={520}
                  step={1}
                  value={offset}
                  onChange={(e) => setOffset(e.target.value)}
                />
              </label>
              {validWeek ? (
                <>
                  <dl className="project-terms">
                    <div>
                      <dt>Opening week</dt>
                      <dd>{calendar(week).label}</dd>
                    </div>
                    <div>
                      <dt>Competing releases</dt>
                      <dd>{competition(state, p.genre, week)} competition</dd>
                    </div>
                    {preview && (
                      <div>
                        <dt>Projected gross with {p.campaign ?? tier}</dt>
                        <dd>
                          {amount(preview.low)} – {amount(preview.high)}
                        </dd>
                      </div>
                    )}
                  </dl>
                  {near.length > 0 && (
                    <div>
                      {near.map((r) => (
                        <p key={r.id} className="project-muted">
                          {r.title} · {calendar(r.week).label}
                        </p>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <p className="project-muted">Choose a whole number from 1 to 520 weeks.</p>
              )}
              {p.phase === 'Ready' &&
                (p.campaign ? (
                  <button
                    className="project-btn primary"
                    disabled={!validWeek || week === p.releaseWeek}
                    onClick={() =>
                      confirm({
                        title: 'Book theatrical release',
                        description:
                          'Open ' +
                          p.title +
                          ' on ' +
                          calendar(week).label +
                          '. The release happens when you advance to that week.',
                        button: 'Book release',
                        command: { type: 'SCHEDULE', projectId: p.id, week },
                      })
                    }
                  >
                    {p.releaseWeek === null ? 'Schedule release' : 'Change release week'}
                  </button>
                ) : (
                  <p className="project-guide">Fund a marketing campaign to book distribution.</p>
                ))}
            </>
          )}
        </div>
      </Panel>
    </div>
  )
}

export function Estimate({ state, project: p }: Pick<OperationsProps, 'state' | 'project'>) {
  const known = roles.every((r) => p.cast[r])
  const devRow = state.journal.find((r) => r.projectId === p.id && r.category === 'Development')
  const dev = devRow ? -devRow.amount : developmentCost(p)
  const termination = state.journal.reduce(
    (sum, r) => sum + (r.projectId === p.id && r.category === 'Termination' ? -r.amount : 0),
    0,
  )
  const costs: [string, number][] = [
    ['Screenplay', dev],
    [
      known ? 'Signed talent' : 'Estimated talent',
      known ? talentCost(state, p) : productionCost(state, p) - dev - termination - physicalCost(p) - stageCost,
    ],
    ['Physical production', physicalCost(p)],
    ['Rental stage', stageCost],
    ['Marketing', p.campaign ? campaignCosts[p.campaign] : 0],
  ]
  if (termination > 0) costs.push(['Termination fees', termination])
  const total = costs.reduce((v, c) => v + c[1], 0)
  return (
    <Panel title="Investment breakdown" icon={<Coins />}>
      <div className="project-stack">
        <div className="project-chart">
          {costs.map(([label, value]) => (
            <div className="project-chart-row" key={label}>
              <span>{label}</span>
              <Progress value={(value / total) * 100} label={label + ' share of investment'} />
              <b>{amount(value)}</b>
            </div>
          ))}
        </div>
        <dl className="project-terms">
          <div>
            <dt>Estimated total investment</dt>
            <dd>{amount(total)}</dd>
          </div>
        </dl>
        {!known && (
          <p className="project-muted">
            Unfilled roles use the lowest catalog fee. Casting decisions update this estimate.
          </p>
        )}
      </div>
    </Panel>
  )
}

export function BoxOffice({ state, project: p }: Pick<OperationsProps, 'state' | 'project'>) {
  const costs = incurredFilmCosts(state, p)
  const net = projectProfit(p)
  return (
    <Panel title="Theatrical report" icon={<Film />}>
      <div className="project-stack">
        <div className="project-release-figures">
          <Metric label="Opening weekend">{amount(p.opening)}</Metric>
          <Metric label="Worldwide gross">{amount(p.gross)}</Metric>
          <Metric label="Theatrical receipts">{amount(p.receipts)}</Metric>
          <Metric label="Production cost">{amount(costs.production)}</Metric>
          <Metric label="Marketing cost">{amount(costs.marketing)}</Metric>
          <Metric label={net < 0 ? 'Net loss' : net > 0 ? 'Net profit' : 'Break-even'}>{amount(net)}</Metric>
          <Metric label="Critics">{p.critic ?? '—'}/100</Metric>
          <Metric label="Audience">{p.audience ?? '—'}/100</Metric>
          <Metric label="Weeks in theaters">{p.boxOffice.length}</Metric>
        </div>
        <div className="project-table-scroll">
          <table className="project-table">
            <thead>
              <tr>
                <th>Week</th>
                <th>Domestic</th>
                <th>International</th>
                <th>Studio receipts</th>
              </tr>
            </thead>
            <tbody>
              {p.boxOffice.map((w, i) => (
                <tr key={w.week}>
                  <td>{i + 1}</td>
                  <td>{amount(w.domestic)}</td>
                  <td>{amount(w.international)}</td>
                  <td>{amount(w.receipts)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Panel>
  )
}

export function MarketForecast({ state, project: p }: Pick<OperationsProps, 'state' | 'project'>) {
  const f = forecast(state, p)
  return (
    <Panel title="Market forecast" icon={<Gauge />}>
      <div className="project-stack">
        <Metric label="Worldwide theatrical gross">
          {amount(f.low)} – {amount(f.high)}
        </Metric>
        <div className="project-inline">
          {f.drivers.map((d) => (
            <span key={d} className="project-chip">
              {d}
            </span>
          ))}
        </div>
        <p className="project-muted">
          The range updates with audience demand, campaign reach and competition around opening week.
        </p>
      </div>
    </Panel>
  )
}

export function Finance({ state, project: p, openFinance, confirm }: OperationsProps) {
  const [budget, setBudget] = useState(String(p.budget / 100))
  const revised = Math.round(Number(budget) * 100)
  const minimum = Math.max(1_000_000, Math.ceil((p.spent + p.committed) / 100))
  const ledger = state.journal.filter((r) => r.projectId === p.id).reverse()
  const settledReceipts = ledger.reduce((sum, r) => sum + (r.paid && r.amount > 0 ? r.amount : 0), 0)
  return (
    <div className="project-tab-area">
      <div className="project-columns">
        <Panel title="Project accounts" icon={<Wallet />}>
          <div className="project-stack">
            <dl className="project-terms">
              <div>
                <dt>Planned production budget</dt>
                <dd>{amount(p.budget)}</dd>
              </div>
              <div>
                <dt>Direct expenses incurred</dt>
                <dd>{amount(p.spent)}</dd>
              </div>
              <div>
                <dt>Remaining commitments</dt>
                <dd>{amount(p.committed)}</dd>
              </div>
              <div>
                <dt>Theatrical receipts earned</dt>
                <dd>{amount(p.receipts)}</dd>
              </div>
              <div>
                <dt>Library income</dt>
                <dd>{amount(p.library)}</dd>
              </div>
              <div>
                <dt>Receipts collected</dt>
                <dd>{amount(settledReceipts)}</dd>
              </div>
              <div>
                <dt>Net contribution to date</dt>
                <dd>{amount(projectProfit(p))}</dd>
              </div>
            </dl>
            {(isEarly(p) || p.phase === 'Shelved') && (
              <form
                className="project-form"
                onSubmit={(e) => {
                  e.preventDefault()
                  confirm({
                    title: 'Revise production budget',
                    description:
                      'Update the planned production scale from ' +
                      amount(p.budget) +
                      ' to ' +
                      amount(revised) +
                      '. Existing expenses and signed contracts carry forward.',
                    button: 'Save budget',
                    command: { type: 'SET_BUDGET', projectId: p.id, budget: revised },
                  })
                }}
              >
                <label className="project-field">
                  Revised production budget in dollars
                  <input
                    type="number"
                    min={minimum}
                    max={250_000_000}
                    step={1}
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                    required
                  />
                </label>
                <button className="project-btn" disabled={revised === p.budget}>
                  Review budget change
                </button>
              </form>
            )}
            <button className="project-btn" onClick={openFinance}>
              Open studio finance
            </button>
          </div>
        </Panel>
        <Estimate state={state} project={p} />
      </div>
      <Panel title="Project ledger" icon={<Monitor />}>
        {ledger.length > 0 ? (
          <div className="project-table-scroll">
            <table className="project-table">
              <thead>
                <tr>
                  <th>Week</th>
                  <th>Description</th>
                  <th>Settlement</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                {ledger.map((r) => (
                  <tr key={r.id}>
                    <td>{calendar(r.week).label}</td>
                    <td>{r.description}</td>
                    <td>{r.paid ? 'Settled' : 'Due ' + calendar(r.dueWeek).label}</td>
                    <td>{amount(r.amount, true)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="project-muted">Your first development payment will appear here.</p>
        )}
      </Panel>
    </div>
  )
}
