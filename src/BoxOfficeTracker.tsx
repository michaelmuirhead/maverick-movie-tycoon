import { useState } from 'react'
import { ChevronDown, Ticket } from 'lucide-react'
import { incurredFilmCosts, projectProfit, type GameState } from './sim'
import { artForFilm, assets, money } from './ui'
import './box-office-tracker.css'

const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

function Figure({
  label,
  cents,
  note,
  tone = '',
}: {
  label: string
  cents: number
  note: string
  tone?: string
}) {
  return (
    <div className={'box-figure ' + tone}>
      <dt>{label}</dt>
      <dd>
        <data value={cents} title={dollars.format(cents / 100)}>
          {money(cents)}
        </data>
        <small>{note}</small>
      </dd>
    </div>
  )
}

export default function BoxOfficeTracker({ state }: { state: GameState }) {
  const [selectedId, setSelectedId] = useState('')
  const playing = state.projects
    .filter((p) => p.phase === 'Released')
    .sort((a, b) => (b.releasedAt ?? 0) - (a.releasedAt ?? 0))
  const film = playing.find((p) => p.id === selectedId) ?? playing[0]
  if (!film) return null
  const lastWeek = film.boxOffice.at(-1)
  const weekGross = lastWeek ? lastWeek.domestic + lastWeek.international : 0
  const costs = incurredFilmCosts(state, film)
  const net = projectProfit(film)
  return (
    <section className="box-watch" aria-label="Box office tracker">
      <div className="box-watch-inner">
        <div className="box-feature">
          <img src={assets(artForFilm(film) + '.jpg')} width="38" height="52" alt="" />
          <div className="box-film">
            <div className="box-caption">
              <Ticket size={14} />
              Box office <span>·</span> Week {film.boxOffice.length}
            </div>
            {playing.length === 1 ? (
              <h2 title={film.title}>{film.title}</h2>
            ) : (
              <div className="box-film-picker">
                <select
                  aria-label="Film in theaters"
                  value={film.id}
                  onChange={(e) => setSelectedId(e.target.value)}
                >
                  {playing.map((p) => (
                    <option value={p.id} key={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
                <ChevronDown size={15} aria-hidden="true" />
              </div>
            )}
          </div>
        </div>
        <dl className="box-figures">
          <Figure
            label="Production cost"
            cents={costs.production}
            note={money(costs.marketing) + ' marketing extra'}
          />
          <Figure label="Worldwide gross" cents={film.gross} note={money(weekGross) + ' this week'} />
          <Figure label="Studio receipts" cents={film.receipts} note="After theater and distributor shares" />
          <Figure
            label={net < 0 ? 'Net loss' : net > 0 ? 'Net profit' : 'Break-even'}
            cents={net}
            note="After all film costs"
            tone={net < 0 ? 'loss' : net > 0 ? 'profit' : ''}
          />
        </dl>
      </div>
    </section>
  )
}
