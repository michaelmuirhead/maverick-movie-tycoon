import { useState } from 'react'
import { ArrowRight, Check, Download, FilePlus2, HardDrive, Save, Upload } from 'lucide-react'
import { calendar, newCareer, type Difficulty, type GameState } from './sim'
import { downloadCareer, readImport, type SaveSlot, type Slot } from './storage'
import { money } from './ui'

interface Props {
  state: GameState
  slot: Slot
  slots: SaveSlot[]
  saving: string
  saveError: string
  select: (id: Slot, next?: GameState) => Promise<boolean>
  save: () => void
  onDone: () => void
}
export default function Settings({ state, slot, slots, saving, saveError, select, save, onDone }: Props) {
  const [mode, setMode] = useState<'list' | 'new' | 'import'>('list')
  const [imported, setImported] = useState<GameState>()
  const [target, setTarget] = useState<Slot>(slot)
  const [difficulty, setDifficulty] = useState<Difficulty>('Standard')
  const [name, setName] = useState('Maverick Pictures')
  const [boss, setBoss] = useState('')
  const [seed, setSeed] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const used = slots.find((r) => r.id === target)
  async function activate(id: Slot, next?: GameState) {
    setBusy(true)
    try {
      if (await select(id, next)) onDone()
    } finally {
      setBusy(false)
    }
  }
  const chooseSlot = () => ([1, 2, 3] as Slot[]).find((id) => !slots.some((s) => s.id === id)) ?? slot
  if (mode !== 'list')
    return (
      <form
        className="stack career-form"
        onSubmit={(e) => {
          e.preventDefault()
          const next =
            mode === 'import'
              ? imported
              : newCareer({
                  studioName: name,
                  executive: boss,
                  difficulty,
                  seed: seed ? Number(seed) : undefined,
                })
          if (next) void activate(target, next)
        }}
      >
        <h3>{mode === 'import' ? 'Import career' : 'Start a new career'}</h3>
        {mode === 'new' ? (
          <>
            <label>
              Studio name
              <input required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            <label>
              Executive name
              <input
                maxLength={80}
                placeholder="Studio Executive"
                value={boss}
                onChange={(e) => setBoss(e.target.value)}
              />
            </label>
            <div className="form-pair">
              <label>
                Difficulty
                <select value={difficulty} onChange={(e) => setDifficulty(e.target.value as Difficulty)}>
                  <option value="Relaxed">Relaxed · $40M</option>
                  <option value="Standard">Standard · $25M</option>
                  <option value="Executive">Executive · $15M</option>
                  <option value="Sandbox">Sandbox · $250M</option>
                </select>
              </label>
              <label>
                World seed
                <input
                  type="number"
                  min="0"
                  max="4294967295"
                  step="1"
                  placeholder="Random"
                  value={seed}
                  onChange={(e) => setSeed(e.target.value)}
                />
              </label>
            </div>
          </>
        ) : (
          imported && (
            <div className="save-preview">
              <b>{imported.studioName}</b>
              <small>
                {calendar(imported.weekIndex).label} · {money(imported.cash)} · {imported.difficulty}
              </small>
            </div>
          )
        )}
        <label>
          Save slot
          <select value={target} onChange={(e) => setTarget(Number(e.target.value) as Slot)}>
            {([1, 2, 3] as Slot[]).map((id) => (
              <option value={id} key={id}>
                {id} · {slots.find((r) => r.id === id)?.state?.studioName ?? 'Empty slot'}
              </option>
            ))}
          </select>
        </label>
        {used && (
          <p className="notice-warning">
            This will replace {used.state?.studioName ?? 'the saved career'} in slot {target}.
          </p>
        )}
        {saveError && (
          <p className="notice-warning" role="alert">
            {saveError}
          </p>
        )}
        <div className="dialog-actions">
          <button className="button" type="button" onClick={() => setMode('list')}>
            Back
          </button>
          <button className="button primary" disabled={busy}>
            {used ? 'Replace career' : mode === 'import' ? 'Import career' : 'Start career'}
          </button>
        </div>
      </form>
    )
  return (
    <div className="stack">
      <div className="save-summary">
        <HardDrive />
        <div>
          <b>{saving}</b>
          <small>
            Career slot {slot} · World seed {state.seed}
          </small>
        </div>
        <button className="button" onClick={save}>
          <Save size={15} />
          Save now
        </button>
      </div>
      {saveError && (
        <p className="notice-warning" role="alert">
          {saveError}
        </p>
      )}
      <h3>Career slots</h3>
      <div className="slots">
        {([1, 2, 3] as Slot[]).map((id) => {
          const record = slots.find((r) => r.id === id)
          const st = id === slot ? state : record?.state
          return (
            <div className="slot-row" key={id}>
              <span className="slot-num">0{id}</span>
              <div>
                <b>{st?.studioName ?? 'Empty slot'}</b>
                <small>
                  {st ? calendar(st.weekIndex).label + ' · ' + money(st.cash) : 'Available for a new career'}
                </small>
              </div>
              {id === slot ? (
                <span className="active-slot">
                  <Check size={14} />
                  Active
                </span>
              ) : (
                <button
                  disabled={busy}
                  className="icon-button"
                  aria-label={(st ? 'Load' : 'Create') + ' career in slot ' + id}
                  onClick={() => {
                    if (record) void activate(id)
                    else {
                      setTarget(id)
                      setMode('new')
                    }
                  }}
                >
                  <ArrowRight size={17} />
                </button>
              )}
            </div>
          )
        })}
      </div>
      <div className="settings-actions">
        <button
          className="button"
          onClick={() => {
            setTarget(chooseSlot())
            setMode('new')
          }}
        >
          <FilePlus2 size={16} />
          New career
        </button>
        <button className="button" onClick={() => downloadCareer(state)}>
          <Download size={16} />
          Export career
        </button>
        <label className="button file-button">
          <Upload size={16} />
          Import career
          <input
            type="file"
            accept=".json,application/json"
            aria-label="Import career file"
            onChange={async (e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (!file) return
              try {
                setImported(await readImport(file))
                setTarget(chooseSlot())
                setError('')
                setMode('import')
              } catch (err) {
                setError(err instanceof Error ? err.message : 'Import failed.')
              }
            }}
          />
        </label>
      </div>
      {error && (
        <p className="notice-warning" role="alert">
          {error}
        </p>
      )}
      <p className="subtle">
        Careers are saved in this browser. Export a copy to move your studio to another device.
      </p>
    </div>
  )
}
