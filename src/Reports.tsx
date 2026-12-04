import { useState } from 'react'
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Banknote,
  Building2,
  CalendarDays,
  Check,
  Clapperboard,
  Clock3,
  CreditCard,
  Landmark,
  ListFilter,
  ReceiptText,
  Trophy,
  Wallet,
  type LucideIcon,
} from 'lucide-react'
import {
  availableCash,
  calendar,
  commitments,
  distress,
  weeklyOverhead,
  type Command,
  type GameState,
} from './sim'
import { creditLimit, million } from './sim/catalog'
import { money } from './ui'
import './reports.css'

interface CommonProps {
  state: GameState
  navigate: (path: string) => void
}
interface FinanceProps extends CommonProps {
  act: (command: Command) => boolean
}

const exact = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 })
const amount = (cents: number) => exact.format(cents / 100)
const dateLabel = (index: number) => {
  const { week, year } = calendar(index)
  return 'Week ' + week + ', ' + year
}

function Figure({
  label,
  value,
  icon: Icon,
  tone = '',
}: {
  label: string
  value: number
  icon: LucideIcon
  tone?: string
}) {
  return (
    <div className={'report-figure ' + tone}>
      <span>
        <Icon size={15} aria-hidden />
        {label}
      </span>
      <strong title={amount(value)}>{money(value)}</strong>
    </div>
  )
}
function MoneyLine({ label, value, emphasis = false }: { label: string; value: number; emphasis?: boolean }) {
  return (
    <div className={'report-money-line' + (emphasis ? ' report-total' : '')}>
      <dt>{label}</dt>
      <dd>{amount(value)}</dd>
    </div>
  )
}
function FinanceSummary({ state, navigate, showLedger }: CommonProps & { showLedger: () => void }) {
  const revenue = state.journal.filter((row) => row.category === 'Theatrical' || row.category === 'Library')
  const earned = revenue.reduce((sum, row) => sum + row.amount, 0)
  const toCollect = revenue.reduce((sum, row) => sum + (row.paid ? 0 : row.amount), 0)
  const settled = state.journal.filter((row) => row.paid && row.dueWeek === state.weekIndex)
  const inflows = settled.reduce((sum, row) => sum + Math.max(0, row.amount), 0)
  const outflows = settled.reduce((sum, row) => sum + Math.min(0, row.amount), 0)
  const reserved = state.projects.filter((p) => p.committed > 0)
  const unpaid = state.journal.filter((row) => !row.paid && row.amount < 0)
  return (
    <>
      <div className="report-figures">
        <Figure label="Available to commit" value={availableCash(state)} icon={Wallet} tone="mint" />
        <Figure label="Cash balance" value={state.cash} icon={Landmark} />
        <Figure label="Reserved commitments" value={commitments(state)} icon={Clock3} />
      </div>
      <div className="report-two-up">
        <section className="report-card">
          <h3>
            <Banknote />
            Weekly cash flow
          </h3>
          <span className="report-caption">{dateLabel(state.weekIndex)}</span>
          <dl>
            <MoneyLine label="Opening cash" value={state.cash - inflows - outflows} />
            <MoneyLine label="Cash received" value={inflows} />
            <MoneyLine label="Cash paid" value={outflows} />
            <MoneyLine label="Closing cash" value={state.cash} emphasis />
          </dl>
        </section>
        <section className="report-card">
          <h3>
            <ReceiptText />
            Studio receipts
          </h3>
          <span className="report-caption">Career to date</span>
          <dl>
            <MoneyLine label="Theatrical and library earnings" value={earned} />
            <MoneyLine label="Collected" value={earned - toCollect} />
            <MoneyLine label="Receivables" value={toCollect} emphasis />
          </dl>
          <p>The distributor pays theatrical earnings two weeks after ticket sales.</p>
        </section>
      </div>
      <section className="report-card">
        <h3>
          <CreditCard />
          Commitments
        </h3>
        {!reserved.length && !unpaid.length ? (
          <p>No outstanding guarantees or unpaid bills.</p>
        ) : (
          <ul className="report-commitments">
            {reserved.map((p) => (
              <li key={p.id}>
                <button type="button" onClick={() => navigate('/projects/' + p.id)}>
                  {p.title}
                  <ArrowUpRight size={14} />
                </button>
                <strong>{amount(p.committed)}</strong>
              </li>
            ))}
            {unpaid.map((r) => (
              <li key={r.id}>
                <span>
                  {r.description} · Due {dateLabel(r.dueWeek)}
                </span>
                <strong>{amount(-r.amount)}</strong>
              </li>
            ))}
          </ul>
        )}
      </section>
      <button className="report-link" type="button" onClick={showLedger}>
        View transaction ledger <ArrowRight size={16} />
      </button>
    </>
  )
}

function Ledger({ state, navigate }: CommonProps) {
  const [status, setStatus] = useState('All')
  const [project, setProject] = useState('All')
  const [category, setCategory] = useState('All')
  const [limit, setLimit] = useState(24)
  const categories = [...new Set(state.journal.map((r) => r.category))].sort()
  const rows = state.journal
    .filter(
      (r) =>
        (status === 'All' || (status === 'Settled' ? r.paid : !r.paid)) &&
        (project === 'All' || (r.projectId ?? 'Studio') === project) &&
        (category === 'All' || r.category === category),
    )
    .reverse()
  return (
    <section className="report-card">
      <h3>
        <ReceiptText />
        Transaction ledger
      </h3>
      <div className="report-filters">
        <label>
          Status
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value)
              setLimit(24)
            }}
          >
            <option>All</option>
            <option>Settled</option>
            <option>Pending</option>
          </select>
        </label>
        <label>
          Project
          <select
            value={project}
            onChange={(e) => {
              setProject(e.target.value)
              setLimit(24)
            }}
          >
            <option value="All">All projects</option>
            <option value="Studio">Studio operations</option>
            {state.projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          Category
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value)
              setLimit(24)
            }}
          >
            <option value="All">All categories</option>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
      </div>
      {!rows.length ? (
        <p className="report-empty">
          {state.journal.length
            ? 'No transactions match these filters.'
            : 'Your opening capital is ' +
              amount(state.openingCash) +
              '. Transactions appear when you spend, earn income, or advance the week.'}
        </p>
      ) : (
        <ul className="report-ledger">
          {rows.slice(0, limit).map((row) => {
            const film = state.projects.find((p) => p.id === row.projectId)
            const status = row.paid ? 'Settled' : row.dueWeek <= state.weekIndex ? 'Due now' : 'Pending'
            return (
              <li key={row.id}>
                <i className={row.amount < 0 ? 'out' : 'in'}>
                  {row.amount < 0 ? <ArrowUpRight /> : <ArrowDownLeft />}
                </i>
                <div className="report-ledger-title">
                  <strong>{row.description}</strong>
                  <small>
                    {row.category} · {dateLabel(row.week)}
                  </small>
                  {film && (
                    <button
                      type="button"
                      className="report-inline"
                      onClick={() => navigate('/projects/' + film.id)}
                    >
                      {film.title}
                      <ArrowUpRight size={12} />
                    </button>
                  )}
                </div>
                <div className="report-amount">
                  <strong className={row.amount > 0 ? 'in' : ''}>{amount(row.amount)}</strong>
                  <small>
                    {status}
                    {row.dueWeek !== row.week ? ' · ' + dateLabel(row.dueWeek) : ''}
                  </small>
                </div>
              </li>
            )
          })}
        </ul>
      )}
      {limit < rows.length && (
        <button className="report-link" type="button" onClick={() => setLimit((n) => n + 24)}>
          Show more transactions <ArrowRight size={15} />
        </button>
      )}
    </section>
  )
}

function Funding({ state, act }: Pick<FinanceProps, 'state' | 'act'>) {
  const [confirm, setConfirm] = useState<'DRAW_LOAN' | 'RESTRUCTURE' | null>(null)
  const [feedback, setFeedback] = useState('')
  const overdue = distress(state)
  const principal = Math.min(state.debt || creditLimit, Math.ceil(creditLimit / 104))
  const interest = Math.round(((state.debt || creditLimit) * 0.08) / 52)
  const approve = () => {
    if (!confirm) return
    const result = act({ type: confirm })
    setFeedback(
      result
        ? confirm === 'DRAW_LOAN'
          ? 'Credit facility funded.'
          : 'Emergency equity received.'
        : 'Review the current balance before trying again.',
    )
    setConfirm(null)
  }
  return (
    <>
      <section className="report-card">
        <h3>
          <Landmark />
          Studio credit facility
        </h3>
        <p>
          The studio can draw one {money(creditLimit)} loan at a time. Principal and interest are payable weekly
          over 104 weeks.
        </p>
        <dl>
          <MoneyLine label="Outstanding principal" value={state.debt} />
          <MoneyLine
            label={state.debt ? 'Next principal installment' : 'First principal installment'}
            value={principal}
          />
          <MoneyLine label="Annual interest rate 8% · next installment" value={interest} />
          <MoneyLine
            label={state.debt ? 'Next payment' : 'First payment'}
            value={principal + interest}
            emphasis
          />
        </dl>
        {state.debt > 0 ? (
          <p>Drawn {dateLabel(state.loanStart!)}. The facility reopens after full repayment.</p>
        ) : (
          confirm !== 'DRAW_LOAN' && (
            <button
              type="button"
              className="report-button"
              onClick={() => {
                setFeedback('')
                setConfirm('DRAW_LOAN')
              }}
            >
              Review {money(creditLimit)} loan <ArrowRight size={15} />
            </button>
          )
        )}
        {confirm === 'DRAW_LOAN' && (
          <div className="report-confirm">
            <strong>Draw {money(creditLimit)} in credit?</strong>
            <p>
              Cash and debt both rise by {money(creditLimit)}. The first scheduled payment is{' '}
              {amount(principal + interest)} next week. Overdue bills settle immediately when funds cover them.
            </p>
            <div>
              <button className="report-button" type="button" onClick={approve}>
                Confirm loan
              </button>
              <button className="report-secondary" type="button" onClick={() => setConfirm(null)}>
                Cancel
              </button>
            </div>
          </div>
        )}
      </section>
      {overdue > 0 && (
        <section className="report-card">
          <h3>
            <Building2 />
            Emergency equity
          </h3>
          <p>
            Outstanding bills total {amount(overdue)}. A rescue investor can cover those bills and supply{' '}
            {money(million)} in additional working capital.
          </p>
          {confirm === 'RESTRUCTURE' ? (
            <div className="report-confirm">
              <strong>Accept {amount(overdue + million)} in emergency equity?</strong>
              <p>
                Studio reputation falls from {state.reputation} to {Math.max(0, state.reputation - 6)}. Existing
                loan terms continue.
              </p>
              <div>
                <button className="report-button" type="button" onClick={approve}>
                  Confirm restructuring
                </button>
                <button className="report-secondary" type="button" onClick={() => setConfirm(null)}>
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <button
              className="report-button"
              type="button"
              onClick={() => {
                setFeedback('')
                setConfirm('RESTRUCTURE')
              }}
            >
              Review equity offer <ArrowRight size={15} />
            </button>
          )}
        </section>
      )}
      {feedback && (
        <p className="report-feedback" role="status">
          <Check size={16} />
          {feedback}
        </p>
      )}
    </>
  )
}

export function Finance({ state, navigate, act }: FinanceProps) {
  const [tab, setTab] = useState<'Overview' | 'Ledger' | 'Funding'>(
    distress(state) > 0 ? 'Funding' : 'Overview',
  )
  return (
    <div className="studio-report">
      <nav aria-label="Finance sections" className="report-tabs">
        {(['Overview', 'Ledger', 'Funding'] as const).map((t) => (
          <button type="button" key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </nav>
      {tab === 'Overview' ? (
        <FinanceSummary state={state} navigate={navigate} showLedger={() => setTab('Ledger')} />
      ) : tab === 'Ledger' ? (
        <Ledger state={state} navigate={navigate} />
      ) : (
        <Funding state={state} act={act} />
      )}
    </div>
  )
}

type EventKind = 'Rival releases' | 'Studio releases' | 'Production' | 'Finance' | 'Awards'
type CalendarEvent = { id: string; week: number; title: string; detail: string; kind: EventKind; path?: string }
const eventIcons: Record<EventKind, LucideIcon> = {
  'Rival releases': Clapperboard,
  'Studio releases': Clapperboard,
  Production: Building2,
  Finance: Banknote,
  Awards: Trophy,
}

export function calendarEvents(s: GameState, horizon: number): CalendarEvent[] {
  const end = s.weekIndex + horizon
  const items: CalendarEvent[] = []
  const add = (item: CalendarEvent) => {
    if (item.week >= s.weekIndex && item.week <= end) items.push(item)
  }
  for (const r of s.rivals)
    if (r.week > s.weekIndex)
      add({
        id: r.id,
        week: r.week,
        title: r.title,
        detail: r.studio + ' · ' + r.genre,
        kind: 'Rival releases',
        path: '/market',
      })
  for (const p of s.projects) {
    const path = '/projects/' + p.id
    if (p.releaseWeek !== null && p.releasedAt === null)
      add({
        id: p.id + '-release',
        week: p.releaseWeek,
        title: p.title,
        detail: 'Scheduled theatrical opening',
        kind: 'Studio releases',
        path,
      })
    if (p.stageWeeks > p.stageWeek && (p.phase !== 'Development' || p.cast.Writer))
      add({
        id: p.id + '-stage',
        week: s.weekIndex + p.stageWeeks - p.stageWeek,
        title: p.title,
        detail: p.phase + ' completion · estimated',
        kind: 'Production',
        path,
      })
    if (p.closedAt !== null) {
      const quarter = Math.floor((s.weekIndex - p.closedAt) / 13) + 1
      if (quarter <= 12)
        add({
          id: p.id + '-library',
          week: p.closedAt + quarter * 13,
          title: p.title,
          detail: 'Library payment · ' + amount(Math.round(p.receipts * 0.02 * 0.7 ** (quarter - 1))),
          kind: 'Finance',
          path,
        })
    }
  }
  for (const r of s.journal)
    if (!r.paid)
      add({
        id: r.id,
        week: Math.max(s.weekIndex, r.dueWeek),
        title: r.amount >= 0 ? 'Distributor payment' : 'Payment due',
        detail: r.description + ' · ' + amount(Math.abs(r.amount)),
        kind: 'Finance',
        path: r.projectId ? '/projects/' + r.projectId : undefined,
      })
  add({
    id: 'office',
    week: s.weekIndex + 1,
    title: 'Studio overhead',
    detail: 'Next weekly payment · ' + amount(weeklyOverhead),
    kind: 'Finance',
  })
  if (s.debt > 0)
    add({
      id: 'credit',
      week: s.weekIndex + 1,
      title: 'Credit facility payment',
      detail:
        'Principal and interest · ' +
        amount(Math.min(s.debt, Math.ceil(creditLimit / 104)) + Math.round((s.debt * 0.08) / 52)),
      kind: 'Finance',
    })
  for (
    let yearIndex = Math.max(1, Math.floor(s.weekIndex / 52));
    yearIndex <= Math.floor(end / 52);
    yearIndex++
  ) {
    const week = yearIndex * 52 + 8
    if (week > s.weekIndex)
      add({
        id: 'awards-' + yearIndex,
        week,
        title: 'Silver Laurel Awards',
        detail: 'Best Picture · ' + (2024 + yearIndex) + ' release year',
        kind: 'Awards',
        path: '/awards',
      })
  }
  return items.sort((a, b) => a.week - b.week || a.title.localeCompare(b.title))
}
export function Calendar({ state, navigate }: CommonProps) {
  const [kind, setKind] = useState('All events')
  const [horizon, setHorizon] = useState(13)
  const events = calendarEvents(state, horizon).filter((e) => kind === 'All events' || e.kind === kind)
  return (
    <div className="studio-report">
      <section className="report-card" aria-label="Upcoming events">
        <div className="report-calendar-heading">
          <CalendarDays size={19} />
          <div>
            <span className="report-caption">Current studio week</span>
            <strong>{calendar(state.weekIndex).label}</strong>
          </div>
        </div>
        <div className="report-filters">
          <label>
            Event type
            <select value={kind} onChange={(e) => setKind(e.target.value)}>
              <option>All events</option>
              {Object.keys(eventIcons).map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
          <label>
            Planning window
            <select value={horizon} onChange={(e) => setHorizon(Number(e.target.value))}>
              {[13, 26, 52, 104].map((n) => (
                <option key={n} value={n}>
                  Next {n} weeks
                </option>
              ))}
            </select>
          </label>
        </div>
        {events.length ? (
          <ul className="report-events">
            {events.map((e) => {
              const date = calendar(e.week),
                Icon = eventIcons[e.kind]
              return (
                <li key={e.id}>
                  <div className="report-event-date">
                    <span>
                      {date.month} {date.year}
                    </span>
                    <b>Wk {date.week}</b>
                  </div>
                  <div className="report-event-copy">
                    <span className="report-event-kind">
                      <Icon size={13} />
                      {e.kind}
                    </span>
                    {e.path ? (
                      <button className="report-inline" type="button" onClick={() => navigate(e.path!)}>
                        {e.title}
                        <ArrowUpRight size={14} />
                      </button>
                    ) : (
                      <strong>{e.title}</strong>
                    )}
                    <small>{e.detail}</small>
                  </div>
                </li>
              )
            })}
          </ul>
        ) : (
          <div className="report-empty">
            <ListFilter size={21} />
            <p>No matching events through {dateLabel(state.weekIndex + horizon)}.</p>
          </div>
        )}
      </section>
    </div>
  )
}
