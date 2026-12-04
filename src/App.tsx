import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ArrowUpRight,
  Award,
  Bell,
  Building2,
  CalendarDays,
  ChartNoAxesColumnIncreasing,
  Check,
  ChevronRight,
  ChevronsRight,
  CircleHelp,
  Clapperboard,
  CheckCheck,
  CircleAlert,
  House,
  Menu,
  PanelLeftClose,
  Settings2,
  SlidersHorizontal,
  Star,
  Trophy,
  Users,
  Wallet,
  X,
} from 'lucide-react'
import Studio, { Profile, type ModalPage } from './Studio'
import Settings from './Settings'
import { Calendar, Finance } from './Reports'
import Hubs from './hubs/Hubs'
import Projects from './projects/Projects'
import { calendar, distress, type GameState } from './sim'
import { Dialog, money } from './ui'
import { useCareer } from './useCareer'
import BoxOfficeTracker from './BoxOfficeTracker'

const pages = [
  { key: 'studio', name: 'Studio', title: 'Studio overview', icon: House },
  { key: 'projects', name: 'Projects', title: 'Projects', icon: Clapperboard },
  { key: 'market', name: 'Market', title: 'Market intelligence', icon: ChartNoAxesColumnIncreasing },
  { key: 'talent', name: 'Talent', title: 'Talent directory', icon: Users },
  { key: 'facilities', name: 'Facilities', title: 'Studio facilities', icon: Building2 },
  { key: 'awards', name: 'Awards', title: 'Awards season', icon: Trophy },
  { key: 'records', name: 'Records', title: 'Studio records', icon: Award },
] as const
const titles: Record<ModalPage, string> = {
  finance: 'Studio finance',
  calendar: 'Studio calendar',
  inbox: 'Studio inbox',
  settings: 'Career settings',
  guide: 'Career guide',
  profile: 'Studio profile',
}
const getRoute = () => window.location.hash.replace(/^#\/?/, '').split('/').filter(Boolean)

function Guide({ navigate }: { navigate: (path: string) => void }) {
  return (
    <div className="stack guide">
      <p className="subtle">Your career moves forward one week each time you choose Advance week.</p>
      {[
        [
          'Choose a screenplay',
          'Open a starter script or write an original concept. Creating a draft is free.',
        ],
        [
          'Develop and cast',
          'Set the production budget, attach a writer and fund development. Cast your director and lead, then reserve a soundstage.',
        ],
        [
          'Greenlight the film',
          'When development is complete and your team is in place, greenlight production. Advance through pre-production, filming and post.',
        ],
        [
          'Find a release window',
          'Select a campaign, compare rival releases and schedule opening week when the cut is ready.',
        ],
        [
          'Collect your receipts',
          'Track reviews, gross and studio earnings in your project report. Theatrical receipts settle two weeks after ticket sales.',
        ],
      ].map(([a, b], i) => (
        <div className="guide-row" key={a}>
          <span>{i + 1}</span>
          <div>
            <h3>{a}</h3>
            <p>{b}</p>
          </div>
        </div>
      ))}
      <button className="button primary" onClick={() => navigate('/projects')}>
        Open projects
        <ChevronRight size={16} />
      </button>
    </div>
  )
}

function Inbox({ state }: { state: GameState }) {
  return (
    <div className="inbox-list">
      {state.notices
        .slice()
        .reverse()
        .map((n) => (
          <div className="briefing-item" key={n.id}>
            <i />
            <div>
              <small>{calendar(n.week).label}</small>
              <p>{n.text}</p>
            </div>
          </div>
        ))}
    </div>
  )
}

export default function App() {
  const [route, setRoute] = useState(getRoute)
  const [modal, setModal] = useState<ModalPage | null>(null)
  const [mobileNav, setMobileNav] = useState(false)
  const [narrow, setNarrow] = useState(() => matchMedia('(max-width:680px)').matches)
  const [toast, setToast] = useState('')
  const [toastFailed, setToastFailed] = useState(false)
  const [seen, setSeen] = useState('')
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const notify = useCallback((message: string, failed = false) => {
    clearTimeout(timer.current)
    setToast(message)
    setToastFailed(failed)
    timer.current = setTimeout(() => setToast(''), 4000)
  }, [])
  const career = useCareer(notify)
  const { state, act } = career
  const page = pages.find((p) => p.key === route[0]) ?? pages[0]
  useEffect(() => {
    const media = matchMedia('(max-width:680px)')
    const resize = () => {
      setNarrow(media.matches)
      if (!media.matches) setMobileNav(false)
    }
    media.addEventListener('change', resize)
    return () => media.removeEventListener('change', resize)
  }, [])
  useEffect(() => {
    if (!mobileNav) return
    const previous = document.activeElement as HTMLElement | null
    document.querySelector<HTMLElement>('.mobile-nav-close')?.focus()
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileNav(false)
    }
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('keydown', escape)
      previous?.focus({ preventScroll: true })
    }
  }, [mobileNav])
  useEffect(() => {
    const sync = () => {
      setRoute(getRoute())
      setMobileNav(false)
      setModal(null)
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', sync)
    return () => {
      window.removeEventListener('hashchange', sync)
      clearTimeout(timer.current)
    }
  }, [])
  useEffect(() => {
    document.title = page.title + ' · Maverick Movie Tycoon'
  }, [page.title])
  const navigate = (path: string) => {
    setModal(null)
    setMobileNav(false)
    window.location.hash = '/' + path.replace(/^\/?/, '')
  }
  const show = (p: ModalPage) => {
    setModal(p)
    setMobileNav(false)
    if (p === 'inbox') setSeen(state?.notices.at(-1)?.id ?? '')
  }
  if (!state)
    return (
      <main className="loading">
        <Clapperboard size={36} />
        <h1>Maverick Movie Tycoon</h1>
        <p>Opening your studio…</p>
      </main>
    )
  const date = calendar(state.weekIndex)
  const navLink = (p: (typeof pages)[number]) => (
    <a
      key={p.key}
      className={'nav-link ' + (p.key === page.key ? 'selected' : '')}
      href={'#/' + p.key}
      aria-current={p.key === page.key ? 'page' : undefined}
      onClick={() => setMobileNav(false)}
      title={p.name}
    >
      <p.icon />
      {p.name}
    </a>
  )
  const initials = state.studioName
    .split(/\s+/)
    .map((x) => x[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
  const stamp = state.notices.at(-1)?.id
  return (
    <div className="game-shell">
      <a
        className="skip"
        href="#main-content"
        onClick={(e) => {
          e.preventDefault()
          document.getElementById('main-content')?.focus()
        }}
      >
        Skip to content
      </a>
      {mobileNav && (
        <button className="nav-scrim" aria-label="Close navigation" onClick={() => setMobileNav(false)} />
      )}
      <aside
        aria-label="Studio navigation"
        inert={narrow && !mobileNav}
        className={'sidebar' + (mobileNav ? ' is-open' : '')}
      >
        <a className="brand" href="#/studio" aria-label="Maverick Movie Tycoon home">
          <img src={import.meta.env.BASE_URL + 'mark.svg'} alt="" />
          <span>
            Maverick<small>Movie Tycoon</small>
          </span>
        </a>
        <button
          className="mobile-nav-close icon-button"
          aria-label="Close menu"
          onClick={() => setMobileNav(false)}
        >
          <PanelLeftClose />
        </button>
        <nav>
          <div className="nav-group-label">Workspace</div>
          {pages.slice(0, 5).map(navLink)}
          <div className="nav-group-label second">Legacy</div>
          {pages.slice(5).map(navLink)}
        </nav>
        <div className="sidebar-bottom">
          <button className="level-card" onClick={() => show('profile')}>
            <span className="level-medal">
              <Star size={17} />
            </span>
            <span>
              <b>Studio level {state.level}</b>
              <small>{state.dp} development points</small>
            </span>
            <ChevronRight size={14} />
          </button>
          <button className="side-utility" onClick={() => show('guide')}>
            <CircleHelp />
            Career guide
          </button>
          <button className="side-utility" onClick={() => show('settings')}>
            <Settings2 />
            Settings
          </button>
          <button className="account" onClick={() => show('settings')}>
            <span className="avatar">{initials}</span>
            <span>
              <b>{state.studioName}</b>
              <small>{state.executive}</small>
            </span>
            <SlidersHorizontal size={14} />
          </button>
        </div>
      </aside>
      <div className="main-shell" inert={mobileNav}>
        <header className="topbar">
          <button
            className="mobile-menu icon-button"
            aria-label="Open navigation"
            onClick={() => setMobileNav(true)}
          >
            <Menu />
          </button>
          <div className="breadcrumbs">
            <span className="crumb-mark">
              <Clapperboard size={15} />
            </span>
            <span>Workspace</span>
            <i>/</i>
            <b>{page.name}</b>
          </div>
          <div className="top-actions">
            <button
              className="top-cash"
              aria-label={'Open studio finance, cash ' + money(state.cash)}
              onClick={() => show('finance')}
            >
              <Wallet size={15} />
              {money(state.cash)}
            </button>
            <button
              className="week-date"
              onClick={() => show('calendar')}
              aria-label={'Open calendar, ' + date.label}
            >
              <CalendarDays size={16} />
              <b>Week {String(date.week).padStart(2, '0')}</b>
              <i />
              <span>
                {date.month} {date.year}
              </span>
            </button>
            <button className="advance-button" onClick={() => act({ type: 'ADVANCE_WEEK' })}>
              Advance week
              <ChevronsRight size={16} />
            </button>
            <button className="bell icon-button" aria-label="Open studio inbox" onClick={() => show('inbox')}>
              <Bell size={18} />
              {stamp !== seen && <i />}
            </button>
          </div>
        </header>
        <BoxOfficeTracker key={career.slot} state={state} />
        <main id="main-content" tabIndex={-1} className="content">
          {career.saveError && (
            <button className="alert-banner" onClick={() => show('settings')}>
              Save needs attention · {career.saveError} <ArrowUpRight size={15} />
            </button>
          )}
          {distress(state) > 0 && (
            <button className="alert-banner" onClick={() => show('finance')}>
              Outstanding payments · {money(distress(state))} due. Review recovery options{' '}
              <ChevronRight size={16} />
            </button>
          )}
          {page.key === 'studio' ? (
            <Studio state={state} act={act} navigate={navigate} show={show} />
          ) : page.key === 'projects' ? (
            <Projects
              state={state}
              act={act}
              path={route}
              navigate={navigate}
              openFinance={() => show('finance')}
            />
          ) : (
            <>
              <div className="page-heading">
                <h1>{page.title}</h1>
              </div>
              <Hubs key={page.key} page={page.key} state={state} act={act} navigate={navigate} />
            </>
          )}
          <footer className="workspace-footer">
            <span>
              <CheckCheck size={14} />
              {career.saving}
            </span>
            <span>Maverick Movie Tycoon · v0.1</span>
          </footer>
        </main>
      </div>
      {modal && (
        <Dialog
          key={modal}
          title={titles[modal]}
          wide={modal === 'finance' || modal === 'calendar'}
          onClose={() => setModal(null)}
        >
          {modal === 'finance' ? (
            <Finance state={state} act={act} navigate={navigate} />
          ) : modal === 'calendar' ? (
            <Calendar state={state} navigate={navigate} />
          ) : modal === 'inbox' ? (
            <Inbox state={state} />
          ) : modal === 'profile' ? (
            <Profile state={state} />
          ) : modal === 'guide' ? (
            <Guide navigate={navigate} />
          ) : (
            <Settings {...career} state={state} onDone={() => navigate('/studio')} />
          )}
        </Dialog>
      )}
      {toast && (
        <div className={'toast' + (toastFailed ? ' failed' : '')} role="status">
          <span>{toastFailed ? <CircleAlert size={15} /> : <Check size={15} />}</span>
          {toast}
          <button className="icon-button" aria-label="Dismiss message" onClick={() => setToast('')}>
            <X size={15} />
          </button>
        </div>
      )}
    </div>
  )
}
