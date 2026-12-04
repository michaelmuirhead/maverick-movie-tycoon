import { useState } from 'react'
import { Award, CalendarDays, ChevronRight, Clapperboard, Gem, History, Sparkles, Trophy } from 'lucide-react'
import { calendar } from '../sim'
import { Empty, GenreLabel, Metric, Panel, Tabs, weekLabel, type HubProps } from './shared'

type View = 'season' | 'history'
export default function Awards({ state, navigate }: HubProps) {
  const [view, setView] = useState<View>('season')
  const [showWins, setShowWins] = useState(false)
  const date = calendar(state.weekIndex)
  const nextCeremonyYear = Math.max(2026, date.year + (date.week >= 9 ? 1 : 0))
  const nextCeremony = (nextCeremonyYear - 2025) * 52 + 8
  const seasonYear = nextCeremonyYear - 1
  const releases = state.projects.filter(
    (p) => p.releasedAt !== null && calendar(p.releasedAt).year === seasonYear,
  )
  const rivalCount = state.rivals.filter(
    (r) => r.week <= state.weekIndex && calendar(r.week).year === seasonYear,
  ).length
  const wins = state.awards.filter((a) => a.projectId !== null)
  const history = [...(showWins ? wins : state.awards)].sort(
    (a, b) => b.year - a.year || a.category.localeCompare(b.category),
  )
  return (
    <>
      <Tabs<View>
        label="Award views"
        selected={view}
        onSelect={setView}
        choices={[
          { value: 'season', title: 'Awards season' },
          { value: 'history', title: 'Winner history' },
        ]}
      />
      {view === 'season' && (
        <>
          <section className="hub-award-banner">
            <div>
              <span className="hub-award-kicker">
                <Sparkles size={14} />
                Annual ceremony
              </span>
              <h2>Silver Laurel Awards</h2>
              <p>The {seasonYear} season recognizes the year’s outstanding theatrical release.</p>
              <span className="hub-award-date">
                <CalendarDays size={15} />
                Week 9, {nextCeremonyYear} <i /> {nextCeremony - state.weekIndex} weeks away
              </span>
            </div>
            <div className="hub-award-mark" aria-hidden="true">
              <Trophy size={58} strokeWidth={1.1} />
            </div>
          </section>
          <div className="hub-metrics">
            <Metric label="Studio wins" value={wins.length} icon={Trophy} tone="amber" />
            <Metric label="Studio prestige" value={state.prestige + ' / 100'} icon={Gem} />
            <Metric
              label="Eligible studio releases"
              value={releases.length}
              icon={Clapperboard}
              tone="mint"
            />
          </div>
          <div className="hub-columns market-columns">
            <Panel
              title="Eligible studio films"
              icon={Clapperboard}
              extra={<span className="hub-note">{seasonYear} releases</span>}
            >
              {releases.length ? (
                <div className="hub-release-list">
                  {releases.map((p) => (
                    <button
                      className="hub-release-row"
                      key={p.id}
                      onClick={() => navigate('/projects/' + p.id)}
                    >
                      <span className="hub-row-name">
                        <strong>{p.title}</strong>
                        <small>{weekLabel(p.releasedAt!)}</small>
                      </span>
                      <GenreLabel genre={p.genre} />
                      <ChevronRight size={15} />
                    </button>
                  ))}
                </div>
              ) : (
                <Empty
                  title="No eligible studio releases"
                  icon={Award}
                  action="Open projects"
                  onAction={() => navigate('/projects')}
                >
                  Films released theatrically in {seasonYear} qualify for this season.
                </Empty>
              )}
            </Panel>
            <Panel title="Best Picture" icon={Trophy}>
              <div className="hub-panel-inner">
                <p>
                  The jury considers critic reception, production quality, and audience response for every
                  qualifying film.
                </p>
                <dl className="hub-facts">
                  <div>
                    <dt>Eligible rival releases so far</dt>
                    <dd>{rivalCount}</dd>
                  </div>
                  <div>
                    <dt>Studio prestige for a win</dt>
                    <dd>+5 up to 100</dd>
                  </div>
                </dl>
              </div>
            </Panel>
          </div>
        </>
      )}
      {view === 'history' && (
        <Panel title="Silver Laurel winners" icon={History}>
          <div className="hub-controls">
            <label>
              Include
              <select
                value={showWins ? 'studio' : 'all'}
                onChange={(e) => setShowWins(e.target.value === 'studio')}
              >
                <option value="all">All studios</option>
                <option value="studio">My studio</option>
              </select>
            </label>
          </div>
          {history.length ? (
            <div className="hub-history-list">
              {history.map((a) => (
                <article key={a.year + a.category} className="hub-history-row">
                  <span className="hub-award-mini">
                    <Trophy size={20} />
                  </span>
                  <div className="hub-row-name">
                    <small>
                      {a.year} · {a.category}
                    </small>
                    <strong>{a.title}</strong>
                    <small>{a.studio}</small>
                  </div>
                  {a.projectId && (
                    <button className="hub-link" onClick={() => navigate('/projects/' + a.projectId)}>
                      View film
                      <ChevronRight size={15} />
                    </button>
                  )}
                </article>
              ))}
            </div>
          ) : (
            <Empty title={showWins ? 'No studio wins yet' : 'The first ceremony is ahead'} icon={Trophy}>
              {showWins
                ? 'Your studio’s winning films will be recorded here.'
                : 'The first Silver Laurel winner is announced in Week 9, 2026.'}
            </Empty>
          )}
        </Panel>
      )}
    </>
  )
}
