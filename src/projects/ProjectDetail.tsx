import { useState } from 'react'
import {
  ArrowLeft,
  CalendarDays,
  Check,
  Clapperboard,
  Coins,
  FileText,
  Film,
  Info,
  Layers,
  Megaphone,
  PenLine,
  Users,
} from 'lucide-react'
import { applyCommand, calendar, forecast, projectProgress, scripts } from '../sim/index'
import type { Project } from '../sim/index'
import { Dialog } from '../ui'
import type { ProjectScreenProps } from './Projects'
import { amount, Crumbs, Metric, Panel, Poster, Progress, scriptArt } from './project-ui'
import {
  BoxOffice,
  Casting,
  Estimate,
  Finance,
  Marketing,
  MarketForecast,
  Milestones,
  NextStep,
  Production,
  Team,
  type Confirmation,
  type DetailTab,
} from './ProjectOperations'

const tabs = [
  { label: 'Overview', icon: Layers },
  { label: 'Production', icon: Clapperboard },
  { label: 'Casting', icon: Users },
  { label: 'Marketing', icon: Megaphone },
  { label: 'Finance', icon: Coins },
] as const

export default function ProjectDetail({
  state,
  project: p,
  act,
  navigate,
  openFinance,
  path,
}: ProjectScreenProps & { project: Project }) {
  const requested = tabs.find((t) => t.label.toLowerCase() === path.at(-1)?.toLowerCase())
  const [tab, setTab] = useState<DetailTab>(requested?.label ?? 'Overview')
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null)
  const [error, setError] = useState('')
  const [renaming, setRenaming] = useState(false)
  const [newTitle, setNewTitle] = useState(p.title)
  const seedScript = scripts.find((s) => s.id === p.scriptId)
  const released = p.releasedAt !== null
  const f = forecast(state, p)
  const progress = projectProgress(p)
  const operations = {
    state,
    project: p,
    act,
    openFinance,
    navigate,
    confirm: (c: Confirmation) => {
      setError('')
      setConfirmation(c)
    },
    select: setTab,
  }
  return (
    <>
      <Crumbs current={p.title} go={() => navigate('/projects')} />
      <header className="project-detail-hero">
        <Poster art={scriptArt(seedScript?.title ?? '')} />
        <div className="project-hero-copy">
          <h1>{p.title}</h1>
          <div className="project-badges">
            <span className="project-chip">{p.genre}</span>
            <span className={'project-chip ' + (released ? 'mint' : 'accent')}>
              <Film size={12} />
              {p.phase}
            </span>
            {p.releaseWeek !== null && (
              <span className="project-chip">
                <CalendarDays size={12} />
                {calendar(p.releaseWeek).label}
              </span>
            )}
          </div>
          {p.logline && <p>{p.logline}</p>}
        </div>
        <div className="project-hero-metrics">
          <Metric label={released ? 'Worldwide gross' : 'Projected worldwide gross'}>
            {released ? amount(p.gross) : amount(f.low) + ' – ' + amount(f.high)}
          </Metric>
          <div className="project-row project-muted">
            <span>Production</span>
            <strong>{progress}%</strong>
          </div>
          <Progress value={progress} label="Film completion" />
        </div>
      </header>
      <nav className="project-detail-tabs" aria-label="Project sections">
        {tabs.map(({ label, icon: Icon }) => (
          <button key={label} aria-pressed={tab === label} onClick={() => setTab(label)}>
            <Icon size={16} />
            {label}
          </button>
        ))}
      </nav>
      {tab === 'Overview' && (
        <div className="project-tab-area">
          <NextStep {...operations} />
          {released && <BoxOffice project={p} />}
          <div className="project-columns">
            <div className="project-stack">
              <Panel
                title="Project overview"
                icon={<Info />}
                extra={
                  !released && (
                    <button
                      className="project-text-btn"
                      onClick={() => {
                        setNewTitle(p.title)
                        setRenaming(true)
                      }}
                    >
                      <PenLine size={13} />
                      Rename
                    </button>
                  )
                }
              >
                <dl className="project-terms">
                  <div>
                    <dt>Screenplay source</dt>
                    <dd>{seedScript?.title ?? 'Commissioned original'}</dd>
                  </div>
                  <div>
                    <dt>Genre</dt>
                    <dd>{p.genre}</dd>
                  </div>
                  <div>
                    <dt>Target audience</dt>
                    <dd>{p.targetAudience ?? 'Mainstream'}</dd>
                  </div>
                  <div>
                    <dt>Target rating</dt>
                    <dd>{p.rating ?? 'PG-13'}</dd>
                  </div>
                  <div>
                    <dt>Entered slate</dt>
                    <dd>{calendar(p.createdWeek).label}</dd>
                  </div>
                  <div>
                    <dt>Planned release</dt>
                    <dd>{p.releaseWeek === null ? 'Unscheduled' : calendar(p.releaseWeek).label}</dd>
                  </div>
                </dl>
              </Panel>
              <Team {...operations} />
            </div>
            <div className="project-stack">
              <Milestones project={p} />
              <Estimate state={state} project={p} />
            </div>
          </div>
          {!released && <MarketForecast state={state} project={p} />}
        </div>
      )}
      {tab === 'Production' && <Production {...operations} />}
      {tab === 'Casting' && <Casting {...operations} />}
      {tab === 'Marketing' && <Marketing key={p.releaseWeek} {...operations} />}
      {tab === 'Finance' && <Finance {...operations} />}
      <div>
        <button className="project-text-btn" onClick={() => navigate('/projects')}>
          <ArrowLeft size={15} />
          Back to projects
        </button>
      </div>
      {confirmation && (
        <Dialog title={confirmation.title} onClose={() => setConfirmation(null)}>
          <div className="project-stack">
            <p className="project-muted">{confirmation.description}</p>
            {confirmation.cost && (
              <div className="project-guide">
                <Coins />
                <strong>{confirmation.cost}</strong>
              </div>
            )}
            {error && (
              <p role="alert" className="project-guide">
                {error}
              </p>
            )}
            <div className="project-form-actions">
              <button className="project-btn" onClick={() => setConfirmation(null)}>
                Cancel
              </button>
              <button
                className="project-btn primary"
                onClick={() => {
                  if (act(confirmation.command)) setConfirmation(null)
                  else {
                    const result = applyCommand(state, confirmation.command)
                    setError(
                      result.ok
                        ? 'The studio could not save the change. Close this dialog to review its status.'
                        : result.message,
                    )
                  }
                }}
              >
                <Check size={16} />
                {confirmation.button}
              </button>
            </div>
          </div>
        </Dialog>
      )}
      {renaming && (
        <Dialog title="Rename project" onClose={() => setRenaming(false)}>
          <form
            className="project-form"
            onSubmit={(e) => {
              e.preventDefault()
              if (act({ type: 'RENAME_PROJECT', projectId: p.id, title: newTitle.trim() })) setRenaming(false)
            }}
          >
            <label className="project-field">
              Film title
              <input
                autoFocus
                required
                value={newTitle}
                maxLength={80}
                onChange={(e) => setNewTitle(e.target.value)}
              />
            </label>
            <div className="project-form-actions">
              <button type="button" className="project-btn" onClick={() => setRenaming(false)}>
                Cancel
              </button>
              <button className="project-btn primary" disabled={!newTitle.trim()}>
                <FileText size={15} />
                Save title
              </button>
            </div>
          </form>
        </Dialog>
      )}
    </>
  )
}
