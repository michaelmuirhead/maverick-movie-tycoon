import { useState } from 'react'
import { BookOpen, ChevronRight, Clapperboard, Crown, Medal, Search, Ticket, TrendingUp } from 'lucide-react'
import { calendar, projectRecords, type Project } from '../sim'
import { artForFilm, assets, money } from '../ui'
import { Empty, Metric, Panel, Tabs, weekLabel, type HubProps } from './shared'

type Measure = 'gross' | 'opening' | 'profit' | 'roi'
const measures: { value: Measure; title: string }[] = [
  { value: 'gross', title: 'Worldwide gross' },
  { value: 'opening', title: 'Opening weekend' },
  { value: 'profit', title: 'Project profit' },
  { value: 'roi', title: 'Return on investment' },
]
const metricText = (p: Project, measure: Measure) => {
  const profit = p.receipts + p.library - p.spent
  if (measure === 'roi')
    return ((profit / Math.max(1, p.spent)) * 100).toLocaleString('en-US', { maximumFractionDigits: 1 }) + '%'
  return money(measure === 'profit' ? profit : p[measure])
}
export default function Records({ state, navigate }: HubProps) {
  const [measure, setMeasure] = useState<Measure>('gross')
  const [year, setYear] = useState('')
  const [query, setQuery] = useState('')
  const released = state.projects.filter((p) => p.releasedAt !== null)
  const years = [...new Set(released.map((p) => calendar(p.releasedAt!).year))].sort((a, b) => b - a)
  const all = projectRecords(state, measure)
  const ranked = all.filter(
    (p) =>
      (!year || calendar(p.releasedAt!).year === Number(year)) &&
      p.title.toLowerCase().includes(query.trim().toLowerCase()),
  )
  const lead = ranked[0]
  const label = measures.find((m) => m.value === measure)!.title
  return (
    <>
      <div className="hub-metrics">
        <Metric label="Theatrical releases" value={released.length} icon={Clapperboard} />
        <Metric
          label="Total worldwide gross"
          value={money(released.reduce((a, p) => a + p.gross, 0))}
          icon={Ticket}
          tone="mint"
        />
        <Metric
          label="Studio library"
          value={state.projects.filter((p) => p.phase === 'Catalog').length + ' films'}
          icon={BookOpen}
          tone="amber"
        />
      </div>
      <Panel
        title="Studio record book"
        icon={Medal}
        extra={<span className="hub-note">{state.difficulty} career</span>}
      >
        <div className="hub-record-tools">
          <Tabs<Measure>
            label="Record rankings"
            choices={measures}
            selected={measure}
            onSelect={setMeasure}
          />
          <div className="hub-controls">
            <label className="hub-search">
              <Search size={16} />
              <input
                aria-label="Search film records"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search films"
              />
            </label>
            <label>
              Released
              <select value={year} onChange={(e) => setYear(e.target.value)}>
                <option value="">All years</option>
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
        {lead ? (
          <>
            <div className="hub-record-lead">
              <img src={assets(artForFilm(lead) + '.jpg')} alt="" />
              <div>
                <span className="hub-award-kicker">
                  <Crown size={15} />
                  Highest {label.toLowerCase()}
                </span>
                <h3>{lead.title}</h3>
                <small>
                  {lead.genre} · {weekLabel(lead.releasedAt!)}
                </small>
              </div>
              <strong>{metricText(lead, measure)}</strong>
            </div>
            <div className="hub-release-list">
              {ranked.map((p, i) => (
                <button className="hub-release-row" key={p.id} onClick={() => navigate('/projects/' + p.id)}>
                  <span className="hub-rank">{i + 1}</span>
                  <span className="hub-row-name">
                    <strong>{p.title}</strong>
                    <small>
                      {calendar(p.releasedAt!).year} · {p.genre} · {p.phase}
                    </small>
                  </span>
                  <b className="hub-money">{metricText(p, measure)}</b>
                  <ChevronRight size={15} />
                </button>
              ))}
            </div>
          </>
        ) : !released.length ? (
          <Empty
            icon={Medal}
            title="Your first record is ahead"
            action="Open projects"
            onAction={() => navigate('/projects')}
          >
            Release a film theatrically to open your studio’s record book.
          </Empty>
        ) : !all.length && measure === 'roi' ? (
          <Empty icon={TrendingUp} title="No qualifying theatrical runs yet">
            Return on investment ranks closed theatrical runs with at least $1 million in project spend.
          </Empty>
        ) : (
          <Empty icon={Search} title="No films match these filters">
            Try a different year or film title.
          </Empty>
        )}
        {released.length > 0 && (
          <p className="hub-footnote">
            {measure === 'roi'
              ? 'ROI is project profit divided by spend for closed runs with at least $1 million in spend.'
              : measure === 'profit'
                ? 'Project profit equals theatrical receipts plus library income, less project spend.'
                : measure === 'opening'
                  ? 'The opening weekend is included in worldwide theatrical gross.'
                  : 'Worldwide theatrical gross includes domestic and international ticket sales.'}
          </p>
        )}
      </Panel>
    </>
  )
}
