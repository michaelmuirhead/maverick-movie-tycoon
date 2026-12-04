import { useEffect, useRef, type ReactNode } from 'react'
import { X, ChevronRight } from 'lucide-react'
import type { Genre, Script, Project } from './sim'

export const assets = (name: string) => import.meta.env.BASE_URL + 'assets/' + name
export const money = (cents: number, full = false) => {
  const dollars = Math.abs(cents) / 100
  const sign = cents < 0 ? '−' : ''
  if (full) return sign + '$' + Math.round(dollars).toLocaleString('en-US')
  const format = (v: number) => Number(v.toFixed(2)).toLocaleString('en-US')
  return (
    sign +
    '$' +
    (dollars >= 1e6
      ? format(dollars / 1e6) + 'M'
      : dollars >= 1e3
        ? format(dollars / 1e3) + 'K'
        : format(dollars))
  )
}
export const colorByGenre: Record<Genre, string> = {
  Thriller: '#a28afb',
  Drama: '#73a4f5',
  Action: '#73c7ae',
  Horror: '#e68fab',
  Comedy: '#e4bc73',
  'Sci-Fi': '#76c2da',
}
export function artForFilm(film: Pick<Script, 'title' | 'genre'> & { id?: string; scriptId?: string }) {
  const id = (film.scriptId || film.id || film.title).toLowerCase()
  if (id.includes('harbor')) return 'harbor'
  if (id.includes('second') || id.includes('chance')) return 'chances'
  if (id.includes('black') || id.includes('ridge')) return 'ridge'
  return film.genre === 'Thriller' || film.genre === 'Horror'
    ? 'harbor'
    : film.genre === 'Drama' || film.genre === 'Comedy'
      ? 'chances'
      : 'ridge'
}
export function FilmPoster({ film, small = false }: { film: Script | Project; small?: boolean }) {
  const art = artForFilm(film)
  return (
    <div className={'film-poster ' + art + (small ? ' small' : '')}>
      <img src={assets(art + '.jpg')} alt="" loading="lazy" />
      <span className="poster-vignette" />
      <span className="poster-title">{film.title}</span>
    </div>
  )
}
export function LinkButton({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button className="text-link" onClick={onClick}>
      {children}
      <ChevronRight size={15} />
    </button>
  )
}
export function Dialog({
  title,
  onClose,
  children,
  wide = false,
}: {
  title: string
  onClose: () => void
  children: ReactNode
  wide?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current
    const trigger = document.activeElement as HTMLElement | null
    el?.showModal()
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      el?.close()
      document.body.style.overflow = overflow
      if (trigger?.isConnected) trigger.focus({ preventScroll: true })
    }
  }, [])
  return (
    <dialog
      ref={ref}
      className={'dialog' + (wide ? ' wide' : '')}
      aria-labelledby="dialog-title"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          const r = e.currentTarget.getBoundingClientRect()
          if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
            onClose()
        }
      }}
    >
      <header>
        <h2 id="dialog-title">{title}</h2>
        <button type="button" className="icon-button" aria-label="Close dialog" onClick={onClose}>
          <X size={20} />
        </button>
      </header>
      <div className="dialog-body">{children}</div>
    </dialog>
  )
}
