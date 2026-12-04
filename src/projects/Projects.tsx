import { useState } from 'react'
import { ArrowLeft, ChevronRight, Clapperboard, Film, ListFilter, Plus, Search } from 'lucide-react'
import { calendar, genres, projectProgress, scripts } from '../sim/index'
import type { Command, GameState, Phase, Script } from '../sim/index'
import { amount, Crumbs, OriginalButton, Poster, ScriptCards, scriptArt } from './project-ui'
import ProjectWizard from './ProjectWizard'
import ProjectDetail from './ProjectDetail'
import './projects.css'

export interface ProjectScreenProps {
  state: GameState
  act: (command: Command) => boolean
  navigate: (path: string) => void
  path: string[]
  openFinance: () => void
}

const activePhases: Phase[] = ['Draft', 'Development', 'Pre-production', 'Filming', 'Post-production', 'Ready']
const allPhases: Phase[] = [...activePhases, 'Released', 'Catalog', 'Shelved']
const groups = ['Active', 'Development', 'Released', 'Shelved', 'All'] as const
type SlateGroup = (typeof groups)[number]

function cards(options: Script[]) {
  return options.map((s) => ({ ...s, genre: s.subgenre, art: scriptArt(s.title) }))
}

function Slate({
  state,
  navigate,
  initialGroup,
}: Pick<ProjectScreenProps, 'state' | 'navigate'> & { initialGroup: SlateGroup }) {
  const [group, setGroup] = useState<SlateGroup>(initialGroup)
  const [query, setQuery] = useState('')
  const [filterOpen, setFilterOpen] = useState(false)
  const [genre, setGenre] = useState('')
  const [phase, setPhase] = useState('')
  const [budget, setBudget] = useState('')
  const [year, setYear] = useState('')
  const available = scripts.filter((s) => !state.projects.some((p) => p.scriptId === s.id))
  const matches = state.projects.filter((p) => {
    const inGroup =
      group === 'All' ||
      (group === 'Active' && activePhases.includes(p.phase)) ||
      (group === 'Development' && ['Draft', 'Development'].includes(p.phase)) ||
      (group === 'Released' && p.releasedAt !== null) ||
      (group === 'Shelved' && p.phase === 'Shelved')
    const inBudget =
      !budget ||
      (budget === 'micro' && p.budget < 300_000_000) ||
      (budget === 'indie' && p.budget >= 300_000_000 && p.budget < 1_000_000_000) ||
      (budget === 'mid' && p.budget >= 1_000_000_000)
    return (
      inGroup &&
      inBudget &&
      p.title.toLowerCase().includes(query.trim().toLowerCase()) &&
      (!genre || genre === p.genre) &&
      (!phase || phase === p.phase) &&
      (!year || (p.releasedAt !== null && String(calendar(p.releasedAt).year) === year))
    )
  })
  const filterCount = [genre, phase, budget, year].filter(Boolean).length
  const years = [
    ...new Set(state.projects.flatMap((p) => (p.releasedAt === null ? [] : [calendar(p.releasedAt).year]))),
  ].sort((a, b) => b - a)
  const reset = () => {
    setPhase('')
    setYear('')
    setBudget('')
    setGenre('')
    setQuery('')
    setGroup('All')
  }
  return (
    <>
      <header className="project-heading">
        <div>
          <h1>Projects</h1>
          <p>Develop scripts, assemble a cast and manage your production slate.</p>
        </div>
        <button className="project-btn primary" onClick={() => navigate('/projects/new')}>
          <Plus size={16} />
          New project
        </button>
      </header>
      <section className="project-collection" aria-label="Production slate">
        <div className="project-section-heading">
          <h2>Production slate</h2>
          <span className="project-muted">
            {state.projects.length} {state.projects.length === 1 ? 'project' : 'projects'}
          </span>
        </div>
        <div className="project-slate">
          <div className="project-toolbar">
            <div className="project-switches" aria-label="Project status">
              {groups.map((item) => (
                <button key={item} aria-pressed={group === item} onClick={() => setGroup(item)}>
                  {item}
                </button>
              ))}
            </div>
            <label className="project-search">
              <Search size={16} />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search titles"
                aria-label="Search project titles"
              />
            </label>
            <button
              className="project-btn project-filter-button"
              onClick={() => setFilterOpen(!filterOpen)}
              aria-expanded={filterOpen}
            >
              <ListFilter size={15} />
              Filters{filterCount > 0 && ` (${filterCount})`}
            </button>
          </div>
          {filterOpen && (
            <div className="project-filters">
              <label className="project-field">
                Genre
                <select value={genre} onChange={(e) => setGenre(e.target.value)}>
                  <option value="">All genres</option>
                  {genres.map((g) => (
                    <option key={g}>{g}</option>
                  ))}
                </select>
              </label>
              <label className="project-field">
                Phase
                <select value={phase} onChange={(e) => setPhase(e.target.value)}>
                  <option value="">All phases</option>
                  {allPhases.map((f) => (
                    <option key={f}>{f}</option>
                  ))}
                </select>
              </label>
              <label className="project-field">
                Budget
                <select value={budget} onChange={(e) => setBudget(e.target.value)}>
                  <option value="">All budgets</option>
                  <option value="micro">Under $3M</option>
                  <option value="indie">$3M to under $10M</option>
                  <option value="mid">$10M and above</option>
                </select>
              </label>
              <label className="project-field">
                Release year
                <select value={year} onChange={(e) => setYear(e.target.value)}>
                  <option value="">All years</option>
                  {years.map((y) => (
                    <option key={y}>{y}</option>
                  ))}
                </select>
              </label>
            </div>
          )}
          {matches.length ? (
            <div className="project-list">
              {matches.map((p) => (
                <button key={p.id} className="project-film-row" onClick={() => navigate('/projects/' + p.id)}>
                  <Poster art={scriptArt(scripts.find((s) => s.id === p.scriptId)?.title ?? '')} />
                  <span className="project-film-info">
                    <strong>{p.title}</strong>
                    <small>
                      {p.genre} · {amount(p.budget)} production budget
                      {p.phase !== 'Draft' && ` · ${projectProgress(p)}% complete`}
                    </small>
                  </span>
                  <span className="project-chip accent">{p.phase}</span>
                  <ChevronRight size={16} />
                </button>
              ))}
            </div>
          ) : (
            <div className="project-empty">
              <span className="project-icon-tile">
                <Clapperboard size={21} />
              </span>
              <div>
                <h3>{state.projects.length ? 'No matching projects' : 'Your slate is open'}</h3>
                <p>
                  {state.projects.length
                    ? 'Try another title, status or filter.'
                    : 'Choose a screenplay below or commission an original to create your first draft.'}
                </p>
                {state.projects.length > 0 && (
                  <button className="project-text-btn" onClick={reset}>
                    Show all projects
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </section>
      <section className="project-collection" aria-label="Script opportunities">
        <div className="project-section-heading">
          <h2>Script opportunities</h2>
          <span className="project-muted">{available.length} available</span>
        </div>
        {available.length > 0 && (
          <ScriptCards scripts={cards(available)} choose={(s) => navigate('/projects/new/' + s.id)} />
        )}
        <OriginalButton onClick={() => navigate('/projects/new/original')} />
      </section>
    </>
  )
}

export default function Projects(props: ProjectScreenProps) {
  const path = props.path.filter(Boolean)
  const [route, scriptId] = path[0] === 'projects' ? path.slice(1) : path
  const back = () => props.navigate('/projects')
  const initialGroup = groups.find((g) => g.toLowerCase() === route?.toLowerCase())
  const available = scripts.filter((s) => !props.state.projects.some((p) => p.scriptId === s.id))
  let screen
  if (!route || initialGroup) {
    screen = (
      <Slate
        key={initialGroup ?? 'slate'}
        state={props.state}
        navigate={props.navigate}
        initialGroup={initialGroup ?? 'Active'}
      />
    )
  } else if (route === 'new' && !scriptId) {
    screen = (
      <>
        <Crumbs current="New project" go={back} />
        <header className="project-heading">
          <div>
            <h1>New project</h1>
            <p>Pick a screenplay for development or create your own concept.</p>
          </div>
        </header>
        <section className="project-collection">
          <div className="project-section-heading">
            <h2>Available screenplays</h2>
            <Film size={19} />
          </div>
          {available.length ? (
            <ScriptCards scripts={cards(available)} choose={(s) => props.navigate('/projects/new/' + s.id)} />
          ) : (
            <p className="project-muted">
              All three screenplays are on your slate. You can commission another original.
            </p>
          )}
          <OriginalButton onClick={() => props.navigate('/projects/new/original')} />
        </section>
      </>
    )
  } else if (route === 'new' && (scriptId === 'original' || available.some((s) => s.id === scriptId))) {
    screen = <ProjectWizard key={scriptId} {...props} script={available.find((s) => s.id === scriptId)} />
  } else {
    const project = props.state.projects.find(
      (p) => p.id === route || (route === 'new' && p.scriptId === scriptId),
    )
    screen = project ? (
      <ProjectDetail key={project.id} {...props} project={project} />
    ) : (
      <>
        <Crumbs current="Project unavailable" go={back} />
        <header className="project-heading">
          <div>
            <h1>Project unavailable</h1>
            <p>This title is outside the current career’s slate.</p>
          </div>
        </header>
        <div>
          <button className="project-btn" onClick={back}>
            <ArrowLeft size={15} />
            Back to projects
          </button>
        </div>
      </>
    )
  }
  return <div className="projects-screen">{screen}</div>
}
