import { useState } from 'react'
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  Building2,
  CalendarDays,
  ChartNoAxesColumnIncreasing,
  ChevronRight,
  Clapperboard,
  Radio,
  Ticket,
} from 'lucide-react'
import { calendar, competition, distress, genres, type Genre, type RivalRelease } from '../sim'
import { colorByGenre, Dialog, money } from '../ui'
import { Empty, GenreLabel, Metric, Panel, Tabs, weekLabel, type HubProps } from './shared'

type View = 'overview' | 'calendar' | 'boxoffice'
export default function Market({ state, act, navigate }: HubProps) {
  const [view, setView] = useState<View>('overview')
  const [genre, setGenre] = useState<Genre | ''>('')
  const [horizon, setHorizon] = useState(13)
  const [detail, setDetail] = useState<RivalRelease | null>(null)
  const [previewGenre, setPreviewGenre] = useState<Genre>('Thriller')
  const [previewOffset, setPreviewOffset] = useState(1)
  const [candidateId, setCandidateId] = useState('')
  const [booking, setBooking] = useState(false)
  const ranked = [...genres].sort((a, b) => state.demand[b] - state.demand[a])
  const upcoming = state.rivals.filter((r) => r.week > state.weekIndex).sort((a, b) => a.week - b.week)
  const quarterEnd = state.weekIndex + 13
  const studioFilms = state.projects.filter((p) => p.releasedAt !== null)
  const marketGross =
    state.rivals.reduce((sum, r) => sum + r.gross, 0) + studioFilms.reduce((sum, p) => sum + p.gross, 0)
  const incomeRanks = [
    ...state.rivals
      .filter((r) => r.week <= state.weekIndex && r.gross > 0)
      .map((r) => ({
        id: r.id,
        title: r.title,
        studio: r.studio,
        genre: r.genre,
        gross: r.gross,
        week: r.week,
        open: () => setDetail(r),
      })),
    ...studioFilms.map((p) => ({
      id: p.id,
      title: p.title,
      studio: state.studioName,
      genre: p.genre,
      gross: p.gross,
      week: p.releasedAt!,
      open: () => navigate('/projects/' + p.id),
    })),
  ].sort((a, b) => b.gross - a.gross || a.week - b.week)
  const scheduled = [
    ...upcoming.map((r) => ({
      id: r.id,
      title: r.title,
      studio: r.studio,
      genre: r.genre,
      week: r.week,
      own: false,
      open: () => setDetail(r),
    })),
    ...state.projects
      .filter((p) => p.releaseWeek !== null && p.releaseWeek > state.weekIndex && p.releasedAt === null)
      .map((p) => ({
        id: p.id,
        title: p.title,
        studio: state.studioName,
        genre: p.genre,
        week: p.releaseWeek!,
        own: true,
        open: () => navigate('/projects/' + p.id),
      })),
  ].sort((a, b) => a.week - b.week || a.title.localeCompare(b.title))

  const calendarRows = scheduled.filter(
    (r) => (!genre || r.genre === genre) && r.week <= state.weekIndex + horizon,
  )
  const ready = state.projects.filter((p) => p.phase === 'Ready' && p.campaign)
  const candidate = ready.find((p) => p.id === candidateId)
  const plannedWeek = state.weekIndex + previewOffset
  const plannedGenre = candidate?.genre ?? previewGenre
  const pressure = competition(state, plannedGenre, plannedWeek)
  const nearby = state.rivals.filter((r) => Math.abs(r.week - plannedWeek) <= 1)
  const renderCalendar = (condensed: boolean) => {
    const rows = condensed ? scheduled.slice(0, 4) : calendarRows
    return rows.length ? (
      <div className="hub-release-list">
        {rows.map((r) => (
          <button type="button" key={r.id} onClick={r.open} className="hub-release-row">
            <span className={'hub-week-tile' + (r.own ? ' own' : '')}>
              <small>WK</small>
              <b>{calendar(r.week).week}</b>
            </span>
            <span className="hub-row-name">
              <strong>{r.title}</strong>
              <small>{r.studio}</small>
            </span>
            <GenreLabel genre={r.genre} />
            <ChevronRight size={15} />
          </button>
        ))}
      </div>
    ) : (
      <Empty title="No releases in this window" icon={CalendarDays}>
        Try a longer window or another genre.
      </Empty>
    )
  }
  return (
    <>
      <Tabs<View>
        label="Market views"
        selected={view}
        onSelect={setView}
        choices={[
          { value: 'overview', title: 'Overview' },
          { value: 'calendar', title: 'Release calendar' },
          { value: 'boxoffice', title: 'Box office' },
        ]}
      />
      {view === 'overview' && (
        <>
          <div className="hub-metrics">
            <Metric label="Most in-demand genre" value={ranked[0]} icon={Activity} />
            <Metric
              label="Rivals in the next 13 weeks"
              value={upcoming.filter((r) => r.week <= quarterEnd).length}
              icon={CalendarDays}
              tone="amber"
            />
            <Metric
              label="Worldwide gross · career to date"
              value={money(marketGross)}
              icon={Ticket}
              tone="mint"
            />
          </div>
          <div className="hub-columns market-columns">
            <Panel
              title="Audience demand"
              icon={BarChart3}
              extra={<span className="hub-note">Index out of 100</span>}
            >
              <div className="hub-demand">
                {ranked.map((g, i) => (
                  <div className="hub-demand-row" key={g}>
                    <div>
                      <small>{String(i + 1).padStart(2, '0')}</small>
                      <span>{g}</span>
                      <b>{state.demand[g]}</b>
                    </div>
                    <div className="hub-track">
                      <i style={{ width: state.demand[g] + '%', backgroundColor: colorByGenre[g] }} />
                    </div>
                  </div>
                ))}
              </div>
            </Panel>
            <Panel
              title="Upcoming releases"
              icon={Clapperboard}
              extra={
                <button className="hub-link" onClick={() => setView('calendar')}>
                  Calendar
                  <ArrowUpRight size={14} />
                </button>
              }
            >
              {renderCalendar(true)}
            </Panel>
          </div>
        </>
      )}
      {view === 'calendar' && (
        <div className="hub-columns market-columns">
          <Panel title="Release calendar" icon={CalendarDays}>
            <div className="hub-controls">
              <label>
                Window
                <select value={horizon} onChange={(e) => setHorizon(Number(e.target.value))}>
                  <option value={4}>Next 4 weeks</option>
                  <option value={13}>Next 13 weeks</option>
                  <option value={26}>Next 26 weeks</option>
                  <option value={52}>Next 52 weeks</option>
                </select>
              </label>
              <label>
                Genre
                <select value={genre} onChange={(e) => setGenre(e.target.value as Genre | '')}>
                  <option value="">All genres</option>
                  {genres.map((g) => (
                    <option key={g}>{g}</option>
                  ))}
                </select>
              </label>
            </div>
            {renderCalendar(false)}
          </Panel>
          <Panel title="Compare a release window" icon={Radio}>
            <div className="hub-panel-inner">
              <label className="hub-field">
                Film
                <select value={candidate?.id ?? ''} onChange={(e) => setCandidateId(e.target.value)}>
                  <option value="">Explore by genre</option>
                  {ready.map((p) => (
                    <option value={p.id} key={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </label>
              {!candidate && (
                <label className="hub-field">
                  Genre
                  <select value={previewGenre} onChange={(e) => setPreviewGenre(e.target.value as Genre)}>
                    {genres.map((g) => (
                      <option key={g}>{g}</option>
                    ))}
                  </select>
                </label>
              )}
              <label className="hub-field">
                Opening week
                <select value={previewOffset} onChange={(e) => setPreviewOffset(Number(e.target.value))}>
                  {Array.from({ length: 52 }, (_, i) => i + 1).map((offset) => (
                    <option key={offset} value={offset}>
                      {weekLabel(state.weekIndex + offset)}
                    </option>
                  ))}
                </select>
              </label>
              <dl className="hub-facts">
                <div>
                  <dt>Opening competition</dt>
                  <dd>{pressure}</dd>
                </div>
                <div>
                  <dt>Genre demand</dt>
                  <dd>{state.demand[plannedGenre]} / 100</dd>
                </div>
              </dl>
              <p>
                {nearby.length
                  ? 'Rival openings within one week: ' + nearby.map((r) => r.title).join(', ') + '.'
                  : 'No rival films open in this three-week window.'}
              </p>
              {candidate ? (
                <>
                  <button
                    className="hub-primary"
                    disabled={candidate.releaseWeek === plannedWeek || !!distress(state)}
                    onClick={() => setBooking(true)}
                  >
                    <CalendarDays size={16} />
                    {candidate.releaseWeek === plannedWeek
                      ? 'Release already scheduled'
                      : 'Review release date'}
                  </button>
                  {!!distress(state) && <p>Resolve the overdue payment before scheduling.</p>}
                </>
              ) : (
                <p className="hub-help">
                  Films with a finished cut and a funded campaign can book a release here.
                </p>
              )}
            </div>
          </Panel>
        </div>
      )}
      {view === 'boxoffice' && (
        <Panel
          title="Worldwide box office"
          icon={ChartNoAxesColumnIncreasing}
          extra={<span className="hub-note">Career to date</span>}
        >
          {incomeRanks.length ? (
            <div className="hub-release-list">
              {incomeRanks.map((r, i) => (
                <button type="button" onClick={r.open} key={r.id} className="hub-release-row">
                  <span className="hub-rank">{i + 1}</span>
                  <span className="hub-row-name">
                    <strong>{r.title}</strong>
                    <small>
                      {r.studio} · {weekLabel(r.week)}
                    </small>
                  </span>
                  <b className="hub-money">{money(r.gross)}</b>
                  <ChevronRight size={15} />
                </button>
              ))}
            </div>
          ) : (
            <Empty icon={Ticket} title="The box office opens with the first release">
              Films from your studio and its rivals appear here as they earn theatrical revenue.
            </Empty>
          )}
        </Panel>
      )}
      {detail && (
        <Dialog title={detail.title} onClose={() => setDetail(null)}>
          <div className="hub-screen hub-dialog-content">
            <div className="hub-detail-chip">
              <Radio size={15} />
              {detail.week > state.weekIndex ? 'Upcoming rival release' : 'Rival release'}
            </div>
            <dl className="hub-facts">
              <div>
                <dt>
                  <Building2 size={15} />
                  Studio
                </dt>
                <dd>{detail.studio}</dd>
              </div>
              <div>
                <dt>Genre</dt>
                <dd>
                  <GenreLabel genre={detail.genre} />
                </dd>
              </div>
              <div>
                <dt>Release</dt>
                <dd>{weekLabel(detail.week)}</dd>
              </div>
              <div>
                <dt>Current genre demand</dt>
                <dd>{state.demand[detail.genre]} / 100</dd>
              </div>
              {detail.week <= state.weekIndex && (
                <div>
                  <dt>Worldwide gross</dt>
                  <dd>{money(detail.gross)}</dd>
                </div>
              )}
            </dl>
          </div>
        </Dialog>
      )}
      {booking && candidate && (
        <Dialog title="Schedule theatrical release" onClose={() => setBooking(false)}>
          <div className="hub-screen hub-dialog-content">
            <p>
              Open <strong>{candidate.title}</strong> in theaters in {weekLabel(plannedWeek)}.
            </p>
            <dl className="hub-facts">
              <div>
                <dt>Genre</dt>
                <dd>{candidate.genre}</dd>
              </div>
              <div>
                <dt>Competition</dt>
                <dd>{pressure}</dd>
              </div>
              {candidate.releaseWeek !== null && (
                <div>
                  <dt>Previous booking</dt>
                  <dd>{weekLabel(candidate.releaseWeek)}</dd>
                </div>
              )}
            </dl>
            <div className="hub-dialog-actions">
              <button className="hub-secondary" onClick={() => setBooking(false)}>
                Cancel
              </button>
              <button
                className="hub-primary"
                onClick={() => {
                  if (act({ type: 'SCHEDULE', projectId: candidate.id, week: plannedWeek })) setBooking(false)
                }}
              >
                Confirm release date
              </button>
            </div>
          </div>
        </Dialog>
      )}
    </>
  )
}
