import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  ChartNoAxesColumnIncreasing,
  ChevronRight,
  Clapperboard,
  Coins,
  FolderOpen,
  Gem,
  Layers3,
  MapPin,
  Plus,
  Radio,
  ScrollText,
  Star,
  Wallet,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useState } from 'react'
import {
  availableCash,
  calendar,
  projectProgress,
  scripts,
  type Command,
  type GameState,
  type Project,
} from './sim'
import { artForFilm, assets, colorByGenre, FilmPoster, LinkButton, money } from './ui'
import { calendarEvents } from './Reports'
import { projectNextStep, type Confirmation } from './projects/ProjectOperations'
import ProjectConfirmation from './projects/ProjectConfirmation'

export type ModalPage = 'finance' | 'calendar' | 'inbox' | 'settings' | 'guide' | 'profile'
type Props = {
  state: GameState
  act: (command: Command) => boolean
  navigate: (path: string) => void
  show: (panel: ModalPage) => void
}

function Metric({
  name,
  value,
  foot,
  icon: Icon,
  tone,
  click,
}: {
  name: string
  value: string
  foot: string
  icon: LucideIcon
  tone: string
  click: () => void
}) {
  return (
    <button className={'metric metric-' + tone} onClick={click}>
      <span className="metric-top">
        <span className="metric-icon">
          <Icon size={17} />
        </span>
        <span>{name}</span>
      </span>
      <strong>{value}</strong>
      <span className="metric-foot">{foot}</span>
    </button>
  )
}

function BannerProductions({ state, act, navigate, show, active }: Props & { active: Project[] }) {
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null)
  return (
    <section className="banner-productions" aria-labelledby="active-productions-heading">
      <header>
        <h3 id="active-productions-heading">
          <Clapperboard size={17} />
          Active productions
        </h3>
        {active.length > 0 && <span className="production-count">{active.length}</span>}
        {active.length === 0 && <span className="productions-empty">No films in production yet</span>}
      </header>
      {active.length > 0 && (
        <ul className="banner-films" role="list">
          {active.map((project) => {
            const path = '/projects/' + project.id
            const progress = projectProgress(project)
            const next = projectNextStep({
              state,
              project,
              act,
              navigate,
              select: (tab) => navigate(path + '/' + tab.toLowerCase()),
              openFinance: () => show('finance'),
              confirm: (c) => setConfirmation({ ...c, title: c.title + ' · ' + project.title }),
            })
            return (
              <li key={project.id} className="banner-film">
                <button className="banner-film-link" onClick={() => navigate(path)}>
                  <img src={assets(artForFilm(project) + '.jpg')} alt="" width="35" height="46" />
                  <span>
                    <b>{project.title}</b>
                    <small>
                      {project.phase} · {progress}% complete
                    </small>
                  </span>
                </button>
                <div className="banner-next">
                  <span>Next action</span>
                  <button onClick={next.run} title={next.help}>
                    {next.action}
                    <ArrowRight size={14} />
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
      {confirmation && (
        <ProjectConfirmation
          state={state}
          act={act}
          confirmation={confirmation}
          close={() => setConfirmation(null)}
        />
      )}
    </section>
  )
}

export default function Studio({ state, act, navigate, show }: Props) {
  const available = scripts.filter((s) => !state.projects.some((p) => p.scriptId === s.id))
  const active = state.projects.filter((p) => !['Released', 'Catalog', 'Shelved'].includes(p.phase))
  const ranked = (Object.keys(state.demand) as (keyof GameState['demand'])[]).sort(
    (a, b) => state.demand[b] - state.demand[a],
  )
  const next = calendarEvents(state, 52)
    .filter((entry) => entry.kind === 'Studio releases' || entry.kind === 'Rival releases')
    .slice(0, 3)
  return (
    <div className="studio-screen">
      <div className="page-heading">
        <h1>Studio overview</h1>
        <span className="status-pill">
          <i />
          {state.difficulty} career
        </span>
      </div>
      <section className="studio-hero" aria-label="Studio headquarters">
        <div className="studio-scene" style={{ backgroundImage: 'url("' + assets('hero.jpg') + '")' }}>
          <div className="hero-content">
            <div className="hero-overline">
              <span className="on-set" />
              <span>Studio headquarters</span>
            </div>
            <h2>{state.studioName}</h2>
            <div className="hero-place">
              <MapPin size={14} /> Los Angeles, California <b>·</b> Est. 2025
            </div>
            <div className="hero-actions">
              <button className="hero-new" onClick={() => navigate('/projects/new')}>
                <Plus size={16} />
                New project
              </button>
              <button className="hero-slate" onClick={() => navigate('/projects')}>
                View slate
                <ArrowRight size={15} />
              </button>
            </div>
          </div>
        </div>
        <BannerProductions state={state} act={act} navigate={navigate} show={show} active={active} />
      </section>
      <div className="metrics">
        <Metric
          name="Studio funds"
          value={money(state.cash)}
          foot={money(availableCash(state)) + ' available to commit'}
          icon={Wallet}
          tone="mint"
          click={() => show('finance')}
        />
        <Metric
          name="Active projects"
          value={String(active.length).padStart(2, '0')}
          foot={state.projects.filter((p) => p.phase === 'Filming').length + ' currently filming'}
          icon={Clapperboard}
          tone="violet"
          click={() => navigate('/projects')}
        />
        <Metric
          name="Reputation"
          value={String(state.reputation)}
          foot="Industry confidence"
          icon={Star}
          tone="blue"
          click={() => show('profile')}
        />
        <Metric
          name="Prestige"
          value={String(state.prestige)}
          foot="Artistic standing"
          icon={Gem}
          tone="gold"
          click={() => navigate('/awards')}
        />
      </div>
      <div className="dashboard-grid">
        <section className="panel script-desk">
          <div className="panel-heading">
            <h2>
              <ScrollText />
              Script opportunities
            </h2>
            <LinkButton onClick={() => navigate('/projects/new')}>Browse all</LinkButton>
          </div>
          {available.length ? (
            <div className="script-cards">
              {available.map((s) => (
                <button
                  key={s.id}
                  className="script-card"
                  onClick={() => navigate('/projects/new/' + s.id)}
                  aria-label={'Develop ' + s.title}
                >
                  <FilmPoster film={s} />
                  <div className="script-meta">
                    <span className="script-genre">
                      <i style={{ background: colorByGenre[s.genre] }} />
                      {s.subgenre}
                    </span>
                    <span className="script-budget">
                      {money(s.budget)} budget
                      <ArrowUpRight size={14} />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <button className="empty-action" onClick={() => navigate('/projects/new/original')}>
              <Plus />
              Commission an original screenplay
            </button>
          )}
        </section>
        <section className="panel pulse-panel">
          <div className="panel-heading">
            <h2>
              <ChartNoAxesColumnIncreasing />
              Market pulse
            </h2>
            <button className="square-link" aria-label="Open market" onClick={() => navigate('/market')}>
              <ArrowUpRight size={17} />
            </button>
          </div>
          <div className="pulse-caption">
            <span>Genre demand</span>
            <span>Index / 100</span>
          </div>
          <div className="demand-rows">
            {ranked.slice(0, 5).map((genre) => (
              <div className="demand-row" key={genre}>
                <div>
                  <span>{genre}</span>
                  <b>{state.demand[genre]}</b>
                </div>
                <div className="meter">
                  <i style={{ width: state.demand[genre] + '%', background: colorByGenre[genre] }} />
                </div>
              </div>
            ))}
          </div>
          <button className="panel-footer" onClick={() => navigate('/market')}>
            Market analysis
            <ArrowRight size={15} />
          </button>
        </section>
      </div>
      <div className="dashboard-grid lower-panels">
        <section className="panel">
          <div className="panel-heading">
            <h2>
              <CalendarDays />
              Release calendar
            </h2>
            <LinkButton onClick={() => show('calendar')}>Full calendar</LinkButton>
          </div>
          {next.map((r) => (
            <button className="calendar-row" key={r.id} onClick={() => show('calendar')}>
              <span className="week-chip">
                WK <b>{String(calendar(r.week).week).padStart(2, '0')}</b>
              </span>
              <span>
                <b>{r.title}</b>
                <small>
                  {r.kind === 'Studio releases' ? state.studioName + ' · Theatrical opening' : r.detail}
                </small>
              </span>
              <ChevronRight size={16} />
            </button>
          ))}
        </section>
        <section className="panel">
          <div className="panel-heading">
            <h2>
              <Radio />
              Studio activity
            </h2>
            <button className="square-link" aria-label="Open inbox" onClick={() => show('inbox')}>
              <ArrowUpRight size={17} />
            </button>
          </div>
          {state.notices
            .slice(-3)
            .reverse()
            .map((n) => (
              <div className="briefing-item" key={n.id}>
                <i />
                <div>
                  <small>WEEK {String(calendar(n.week).week).padStart(2, '0')}</small>
                  <p>{n.text}</p>
                </div>
              </div>
            ))}
        </section>
      </div>
    </div>
  )
}

export function Profile({ state }: { state: GameState }) {
  return (
    <div className="stack">
      <h3>{state.studioName}</h3>
      <p className="subtle">
        {state.executive} · {state.difficulty} career · Los Angeles
      </p>
      {[
        {
          icon: Layers3,
          title: 'Studio level',
          value: state.level,
          desc: state.xp + ' cumulative experience points',
        },
        {
          icon: Coins,
          title: 'Development points',
          value: state.dp,
          desc: 'Earned through completed films and studio milestones',
        },
        {
          icon: Star,
          title: 'Reputation',
          value: state.reputation + '/100',
          desc: 'Commercial reliability and industry confidence',
        },
        {
          icon: Gem,
          title: 'Prestige',
          value: state.prestige + '/100',
          desc: 'Artistic standing in the industry',
        },
        {
          icon: FolderOpen,
          title: 'Studio library',
          value: state.projects.filter((p) => p.phase === 'Catalog').length,
          desc: 'Films with completed theatrical runs',
        },
      ].map((row) => (
        <div className="info-row" key={row.title}>
          <row.icon size={19} />
          <div>
            <b>{row.title}</b>
            <small>{row.desc}</small>
          </div>
          <strong>{row.value}</strong>
        </div>
      ))}
    </div>
  )
}
