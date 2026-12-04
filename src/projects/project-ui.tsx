import type { ReactNode } from 'react'
import { ArrowUpRight, Check, ChevronRight, Circle, Clapperboard, Film, PenLine, Star } from 'lucide-react'
import { assets, money as amount } from '../ui'
export { amount }

export type ScriptCardData = {
  id: string
  title: string
  genre: string
  logline: string
  budget: number
  art: string
}

const artForTitle: Record<string, string> = {
  'Harbor Point': 'harbor',
  'Second Chances': 'chances',
  'Black Ridge': 'ridge',
}

export function scriptArt(title: string) {
  const art = artForTitle[title]
  return art ? assets(art + '.jpg') : ''
}

export function Poster({ art, className = '' }: { art: string; className?: string }) {
  return (
    <div className={`project-poster ${className}`} aria-hidden="true">
      <Film size={28} />
      {art && (
        <img
          src={art}
          alt=""
          onError={(event) => {
            event.currentTarget.hidden = true
          }}
        />
      )}
    </div>
  )
}

export function Panel({
  title,
  icon,
  extra,
  children,
}: {
  title: string
  icon?: ReactNode
  extra?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="project-panel">
      <div className="project-panel-heading">
        <h2>
          {icon}
          {title}
        </h2>
        {extra}
      </div>
      <div className="project-panel-body">{children}</div>
    </section>
  )
}

export function Metric({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="project-metric">
      <span>{label}</span>
      <strong>{children}</strong>
    </div>
  )
}

export function Progress({ value, label }: { value: number; label: string }) {
  const percent = Math.max(0, Math.min(100, Math.round(value)))
  return (
    <div
      className="project-progress"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
    >
      <i style={{ width: `${percent}%` }} />
    </div>
  )
}

export function ScriptCards({
  scripts,
  choose,
}: {
  scripts: ScriptCardData[]
  choose: (script: ScriptCardData) => void
}) {
  return (
    <div className="project-script-grid">
      {scripts.map((script) => (
        <button
          type="button"
          key={script.id}
          className="project-script-card"
          onClick={() => choose(script)}
          aria-label={`Develop ${script.title}`}
        >
          <div className="project-script-art">
            <Poster art={script.art} />
            <span>
              <Clapperboard size={13} />
              {script.genre}
            </span>
          </div>
          <div className="project-script-copy">
            <h3>{script.title}</h3>
            <p>{script.logline}</p>
            <div className="project-script-foot">
              <span>{amount(script.budget)} suggested budget</span>
              <ArrowUpRight size={17} />
            </div>
          </div>
        </button>
      ))}
    </div>
  )
}

export function Crumbs({ current, go }: { current: string; go: () => void }) {
  return (
    <nav className="project-crumbs" aria-label="Breadcrumb">
      <button type="button" onClick={go}>
        Projects
      </button>
      <ChevronRight size={13} />
      <span>{current}</span>
    </nav>
  )
}

export function OriginalButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="project-original" onClick={onClick}>
      <span className="project-icon-tile">
        <PenLine size={21} />
      </span>
      <span>
        <strong>Commission an original</strong>
        <small>Set the title, genre and premise of your own screenplay.</small>
      </span>
      <ChevronRight size={18} />
    </button>
  )
}

export function Timeline({ labels, index }: { labels: string[]; index: number }) {
  return (
    <ol className="project-timeline">
      {labels.map((label, i) => (
        <li
          key={label}
          className={i < index ? 'done' : i === index ? 'current' : ''}
          aria-current={i === index ? 'step' : undefined}
        >
          <span>
            {i < index ? (
              <Check size={14} />
            ) : i === labels.length - 1 ? (
              <Star size={13} />
            ) : (
              <Circle size={8} />
            )}
          </span>
          <strong>{label}</strong>
        </li>
      ))}
    </ol>
  )
}
