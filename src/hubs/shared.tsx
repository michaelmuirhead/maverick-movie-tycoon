import type { ReactNode } from 'react'
import { ArrowUpRight, Clapperboard, type LucideIcon } from 'lucide-react'
import { calendar, type Command, type GameState, type Genre } from '../sim'
import { colorByGenre } from '../ui'

export interface HubProps {
  state: GameState
  act: (command: Command) => boolean
  navigate: (path: string) => void
}

export const weekLabel = (index: number) => {
  const { week, year } = calendar(index)
  return `Week ${week}, ${year}`
}

export function Panel({
  title,
  icon: Icon,
  extra,
  children,
  className = '',
}: {
  title: string
  icon: LucideIcon
  extra?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section className={'hub-panel ' + className}>
      <div className="hub-panel-title">
        <h2>
          <Icon size={18} />
          {title}
        </h2>
        {extra}
      </div>
      {children}
    </section>
  )
}

export function Tabs<T extends string>({
  choices,
  selected,
  onSelect,
  label,
}: {
  choices: { value: T; title: string }[]
  selected: T
  onSelect: (value: T) => void
  label: string
}) {
  return (
    <nav className="hub-tabs" aria-label={label}>
      {choices.map(({ value, title }) => (
        <button key={value} type="button" aria-pressed={value === selected} onClick={() => onSelect(value)}>
          {title}
        </button>
      ))}
    </nav>
  )
}

export function GenreLabel({ genre }: { genre: Genre }) {
  return (
    <span className="hub-genre">
      <i style={{ backgroundColor: colorByGenre[genre] }} />
      {genre}
    </span>
  )
}

export function Metric({
  label,
  value,
  icon: Icon,
  tone = '',
}: {
  label: string
  value: ReactNode
  icon: LucideIcon
  tone?: string
}) {
  return (
    <article className={'hub-metric ' + tone}>
      <div className="hub-metric-icon">
        <Icon size={20} />
      </div>
      <div>
        <small>{label}</small>
        <strong>{value}</strong>
      </div>
    </article>
  )
}

export function Empty({
  title,
  children,
  action,
  onAction,
  icon: Icon = Clapperboard,
}: {
  title: string
  children: ReactNode
  action?: string
  onAction?: () => void
  icon?: LucideIcon
}) {
  return (
    <div className="hub-empty">
      <span>
        <Icon size={24} strokeWidth={1.45} />
      </span>
      <h3>{title}</h3>
      <p>{children}</p>
      {action && (
        <button type="button" className="hub-link" onClick={onAction}>
          {action}
          <ArrowUpRight size={14} />
        </button>
      )}
    </div>
  )
}

export function Meter({ label, value, color }: { label: string; value: number; color?: string }) {
  return (
    <div className="hub-meter">
      <div>
        <span>{label}</span>
        <b>
          {value}
          <small> / 100</small>
        </b>
      </div>
      <div className="hub-track">
        <i style={{ width: value + '%', background: color }} />
      </div>
    </div>
  )
}
