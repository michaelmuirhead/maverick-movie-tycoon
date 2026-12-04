import { useState } from 'react'
import {
  ArrowUpRight,
  Building2,
  CalendarCheck2,
  Clapperboard,
  Film,
  KeyRound,
  MapPin,
  Warehouse,
} from 'lucide-react'
import { availableCash, distress, stageCost, weeklyOverhead } from '../sim'
import { stageHeld } from '../sim/selectors'
import { assets, Dialog, money } from '../ui'
import { Empty, Metric, Panel, type HubProps } from './shared'

export default function Facilities({ state, act, navigate }: HubProps) {
  const [projectId, setProjectId] = useState('')
  const [confirming, setConfirming] = useState(false)
  const reserved = state.projects.find(stageHeld)
  const developing = state.projects.find((p) => p.phase === 'Development')
  const available = state.projects.filter((p) => ['Draft', 'Development'].includes(p.phase) && !p.stageBooked)
  const selected = available.find((p) => p.id === projectId) ?? available[0]
  const funds = availableCash(state)
  const block = reserved
    ? 'The stage opens when photography wraps on ' + reserved.title + '.'
    : distress(state)
      ? 'Resolve the overdue payment in Finance before reserving.'
      : !selected
        ? 'Add a project to your slate to reserve the stage.'
        : funds < stageCost
          ? 'The rental requires ' + money(stageCost - funds) + ' more in available funds.'
          : ''
  return (
    <>
      <div className="hub-metrics">
        <Metric
          label="Stage availability"
          value={reserved ? 'Booked' : 'Available'}
          icon={Warehouse}
          tone={reserved ? 'amber' : 'mint'}
        />
        <Metric label="Development offices in use" value={developing ? '1 / 1' : '0 / 1'} icon={Building2} />
        <Metric label="Weekly studio overhead" value={money(weeklyOverhead)} icon={KeyRound} tone="amber" />
      </div>
      <div className="hub-columns market-columns">
        <section className="hub-panel hub-facility">
          <div className="hub-stage-image">
            <img
              src={assets('soundstage.jpg')}
              alt="The rented soundstage with an illuminated set and camera crane"
            />
            <span className="hub-image-chip">
              <MapPin size={13} />
              Studio campus
            </span>
          </div>
          <div className="hub-facility-body">
            <div className="hub-detail-chip">
              <Warehouse size={14} />
              Production facility
            </div>
            <h2>Rental soundstage</h2>
            <p>A dedicated stage for one production, reserved through the end of principal photography.</p>
            <dl className="hub-facts">
              <div>
                <dt>Reservation fee</dt>
                <dd>{money(stageCost, true)}</dd>
              </div>
              <div>
                <dt>Stage capacity</dt>
                <dd>1 film</dd>
              </div>
              <div>
                <dt>Current booking</dt>
                <dd>{reserved?.title ?? 'Available'}</dd>
              </div>
            </dl>
          </div>
        </section>
        <div className="hub-profile-column">
          <Panel title="Stage bookings" icon={CalendarCheck2}>
            {reserved ? (
              <div className="hub-panel-inner">
                <span className="hub-detail-chip">
                  <Film size={15} />
                  Stage reserved
                </span>
                <h3>{reserved.title}</h3>
                <p>
                  {reserved.phase} · {block}
                </p>
                <button className="hub-link" onClick={() => navigate('/projects/' + reserved.id)}>
                  View project
                  <ArrowUpRight size={14} />
                </button>
              </div>
            ) : available.length ? (
              <div className="hub-panel-inner">
                <label className="hub-field">
                  Choose a production
                  <select value={selected.id} onChange={(e) => setProjectId(e.target.value)}>
                    {available.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title}
                      </option>
                    ))}
                  </select>
                </label>
                <button className="hub-primary" disabled={!!block} onClick={() => setConfirming(true)}>
                  <CalendarCheck2 size={15} />
                  Review reservation
                </button>
                {block && <p className="hub-help">{block}</p>}
              </div>
            ) : (
              <Empty
                title="No stage requests"
                icon={CalendarCheck2}
                action="Open projects"
                onAction={() => navigate('/projects')}
              >
                Drafts and films in development can reserve the soundstage before greenlight.
              </Empty>
            )}
          </Panel>
          <Panel title="Development office" icon={Building2}>
            <div className="hub-panel-inner">
              <div className="hub-office">
                <img src={assets('offices.jpg')} alt="" />
                <div>
                  <strong>Leased production office</strong>
                  <small>{developing ? 'In use' : 'Available'}</small>
                </div>
              </div>
              {developing ? (
                <button className="hub-link" onClick={() => navigate('/projects/' + developing.id)}>
                  {developing.title}
                  <ArrowUpRight size={14} />
                </button>
              ) : (
                <p>
                  One screenplay can be developed at a time. Start development from the project’s production
                  plan.
                </p>
              )}
            </div>
          </Panel>
        </div>
      </div>
      {confirming && selected && (
        <Dialog title="Reserve the soundstage" onClose={() => setConfirming(false)}>
          <div className="hub-screen hub-dialog-content">
            <p>
              Hold the studio’s rental stage for <strong>{selected.title}</strong> through the end of filming.
            </p>
            <dl className="hub-facts">
              <div>
                <dt>Reservation commitment</dt>
                <dd>{money(stageCost, true)}</dd>
              </div>
              <div>
                <dt>Available funds after booking</dt>
                <dd>{money(funds - stageCost, true)}</dd>
              </div>
            </dl>
            <div className="hub-dialog-actions">
              <button className="hub-secondary" onClick={() => setConfirming(false)}>
                Cancel
              </button>
              <button
                className="hub-primary"
                disabled={!!block}
                onClick={() => {
                  if (act({ type: 'BOOK_STAGE', projectId: selected.id })) setConfirming(false)
                }}
              >
                <Clapperboard size={16} />
                Reserve for {money(stageCost)}
              </button>
            </div>
          </div>
        </Dialog>
      )}
    </>
  )
}
