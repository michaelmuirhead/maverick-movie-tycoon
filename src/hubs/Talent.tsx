import { useState } from 'react'
import {
  ArrowUpRight,
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  FileSignature,
  Search,
  Star,
  UserRound,
  UsersRound,
} from 'lucide-react'
import { availableCash, distress, talentAvailable, type Role, type Talent } from '../sim'
import { assets, Dialog, money } from '../ui'
import { Empty, GenreLabel, Meter, Panel, Tabs, weekLabel, type HubProps } from './shared'

const photos: Record<string, string> = {
  'actor-1': 'elena',
  'actor-2': 'cole',
  'actor-3': 'harper',
  'actor-4': 'darius',
  'actor-5': 'lena',
  'actor-6': 'miles',
}
function Portrait({ person, large = false }: { person: Talent; large?: boolean }) {
  const photo = photos[person.id]
  return (
    <span aria-hidden="true" className={'hub-avatar ' + (large ? 'large ' : '') + person.role.toLowerCase()}>
      {photo ? (
        <img src={assets(photo + '.jpg')} alt="" />
      ) : (
        person.name
          .split(' ')
          .map((n) => n[0])
          .slice(0, 2)
          .join('')
      )}
    </span>
  )
}

export default function TalentHub({ state, act, navigate }: HubProps) {
  const [role, setRole] = useState<Role>('Actor')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const [sort, setSort] = useState('directory')
  const [page, setPage] = useState(0)
  const [focused, setFocused] = useState('')
  const [projectId, setProjectId] = useState('')
  const [confirming, setConfirming] = useState(false)
  const matches = state.talent.filter(
    (t) =>
      t.role === role &&
      t.name.toLowerCase().includes(query.toLowerCase().trim()) &&
      (filter === 'all' || talentAvailable(state, t) === (filter === 'available')),
  )
  if (sort === 'craft') matches.sort((a, b) => b.craft - a.craft)
  if (sort === 'fee') matches.sort((a, b) => a.fee - b.fee)
  if (sort === 'star') matches.sort((a, b) => b.starPower - a.starPower)
  const pageSize = 6
  const last = Math.max(0, Math.ceil(matches.length / pageSize) - 1)
  const current = Math.min(page, last)
  const visible = matches.slice(current * pageSize, (current + 1) * pageSize)
  const person = visible.find((t) => t.id === focused) ?? visible[0]
  const eligible = person
    ? state.projects.filter((p) => ['Draft', 'Development'].includes(p.phase) && !p.cast[person.role])
    : []
  const chosen = eligible.find((p) => p.id === projectId) ?? eligible[0]
  const available = !!person && talentAvailable(state, person)
  const funds = availableCash(state)
  const block = !person
    ? ''
    : !available
      ? 'This talent is currently booked.'
      : !eligible.length
        ? 'A draft or development project needs an open ' + person.role.toLowerCase() + ' role.'
        : distress(state)
          ? 'Resolve the overdue payment in Finance before signing.'
          : funds < person.fee
            ? 'Signing requires ' + money(person.fee - funds) + ' more in available funds.'
            : ''
  const credits = person ? state.projects.filter((p) => p.cast[person.role] === person.id) : []
  return (
    <>
      <Tabs<Role>
        label="Talent roles"
        selected={role}
        onSelect={(r) => {
          setRole(r)
          setPage(0)
          setFocused('')
        }}
        choices={[
          { value: 'Actor', title: 'Actors' },
          { value: 'Director', title: 'Directors' },
          { value: 'Writer', title: 'Writers' },
        ]}
      />
      <div className="hub-columns talent-columns">
        <Panel
          title="Talent directory"
          icon={UsersRound}
          extra={<span className="hub-note">{matches.length} profiles</span>}
        >
          <div className="hub-directory-tools">
            <label className="hub-search">
              <Search size={16} />
              <input
                type="search"
                placeholder="Search names"
                aria-label="Search talent names"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setPage(0)
                }}
              />
            </label>
            <div className="hub-controls compact">
              <label>
                Availability
                <select
                  value={filter}
                  onChange={(e) => {
                    setFilter(e.target.value)
                    setPage(0)
                  }}
                >
                  <option value="all">Everyone</option>
                  <option value="available">Available</option>
                  <option value="booked">Booked</option>
                </select>
              </label>
              <label>
                Sort by
                <select
                  value={sort}
                  onChange={(e) => {
                    setSort(e.target.value)
                    setPage(0)
                  }}
                >
                  <option value="directory">Directory order</option>
                  <option value="star">Star power</option>
                  <option value="craft">Craft</option>
                  <option value="fee">Lowest fee</option>
                </select>
              </label>
            </div>
          </div>
          {visible.length ? (
            <>
              <div className="hub-talent-list">
                {visible.map((t) => (
                  <button
                    type="button"
                    key={t.id}
                    aria-pressed={person?.id === t.id}
                    onClick={() => {
                      setFocused(t.id)
                      setProjectId('')
                    }}
                  >
                    <Portrait person={t} />
                    <span className="hub-row-name">
                      <strong>{t.name}</strong>
                      <small>
                        {t.genre} · {money(t.fee)}
                      </small>
                    </span>
                    <span className="hub-star" aria-label={t.starPower + ' star power'}>
                      <Star size={13} />
                      {t.starPower}
                    </span>
                  </button>
                ))}
              </div>
              <div className="hub-pager">
                <button
                  aria-label="Previous profiles"
                  disabled={current === 0}
                  onClick={() => {
                    setPage(current - 1)
                    setFocused('')
                  }}
                >
                  <ChevronLeft size={16} />
                </button>
                <span>
                  Page {current + 1} of {last + 1}
                </span>
                <button
                  aria-label="Next profiles"
                  disabled={current >= last}
                  onClick={() => {
                    setPage(current + 1)
                    setFocused('')
                  }}
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </>
          ) : (
            <Empty title="No matching profiles" icon={Search}>
              Try a different name, role, or availability filter.
            </Empty>
          )}
        </Panel>
        {person && (
          <div className="hub-profile-column">
            <section className="hub-panel hub-profile">
              <div className="hub-profile-head">
                <Portrait person={person} large />
                <div>
                  <p>{person.role}</p>
                  <h2>{person.name}</h2>
                  <GenreLabel genre={person.genre} />
                </div>
              </div>
              <div className="hub-profile-body">
                <div className="hub-skill-meters">
                  <Meter label="Craft" value={person.craft} />
                  <Meter label="Star power" value={person.starPower} color="#e5b46e" />
                </div>
                <dl className="hub-facts">
                  <div>
                    <dt>Quoted fee</dt>
                    <dd>{money(person.fee, true)}</dd>
                  </div>
                  <div>
                    <dt>Availability</dt>
                    <dd className={available ? 'hub-good' : ''}>
                      {available
                        ? 'Available'
                        : person.availableFrom > state.weekIndex
                          ? 'From ' + weekLabel(person.availableFrom)
                          : 'In production'}
                    </dd>
                  </div>
                </dl>
                {eligible.length > 0 && (
                  <label className="hub-field">
                    Project
                    <select value={chosen.id} onChange={(e) => setProjectId(e.target.value)}>
                      {eligible.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.title}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <button className="hub-primary" disabled={!!block} onClick={() => setConfirming(true)}>
                  <FileSignature size={16} />
                  Review contract
                </button>
                {block && (
                  <p className="hub-help">
                    {block}
                    {!eligible.length && (
                      <button className="hub-link inline" onClick={() => navigate('/projects')}>
                        Open projects
                        <ArrowUpRight size={13} />
                      </button>
                    )}
                  </p>
                )}
              </div>
            </section>
            <Panel
              title="Studio credits"
              icon={Clapperboard}
              extra={<span className="hub-note">{credits.length}</span>}
            >
              {credits.length ? (
                <div className="hub-release-list">
                  {credits.map((p) => (
                    <button
                      className="hub-release-row"
                      key={p.id}
                      onClick={() => navigate('/projects/' + p.id)}
                    >
                      <span className="hub-row-name">
                        <strong>{p.title}</strong>
                        <small>{p.phase}</small>
                      </span>
                      <ChevronRight size={15} />
                    </button>
                  ))}
                </div>
              ) : (
                <p className="hub-plain-empty">
                  {person.name} has no credits with {state.studioName} yet.
                </p>
              )}
            </Panel>
          </div>
        )}
        {!person && (
          <Panel title="Talent profile" icon={UserRound}>
            <Empty icon={UsersRound} title="Select a profile">
              Choose someone from the directory to see their credits and contract terms.
            </Empty>
          </Panel>
        )}
      </div>
      {confirming && person && chosen && (
        <Dialog title={'Sign ' + person.name} onClose={() => setConfirming(false)}>
          <div className="hub-screen hub-dialog-content">
            <p>
              Sign {person.name} as {chosen.title}’s{' '}
              {person.role === 'Actor' ? 'lead actor' : person.role.toLowerCase()} for one film.
            </p>
            <dl className="hub-facts">
              <div>
                <dt>Contract fee</dt>
                <dd>{money(person.fee, true)}</dd>
              </div>
              <div>
                <dt>Available after signing</dt>
                <dd>{money(funds - person.fee, true)}</dd>
              </div>
            </dl>
            <p className="hub-help">The fee becomes a project commitment when you sign.</p>
            <div className="hub-dialog-actions">
              <button className="hub-secondary" onClick={() => setConfirming(false)}>
                Cancel
              </button>
              <button
                className="hub-primary"
                disabled={!!block}
                onClick={() => {
                  if (act({ type: 'CAST', projectId: chosen.id, talentId: person.id })) setConfirming(false)
                }}
              >
                <BadgeCheck size={16} />
                Sign for {money(person.fee)}
              </button>
            </div>
          </div>
        </Dialog>
      )}
    </>
  )
}
