import { useCallback, useEffect, useRef, useState } from 'react'
import { applyCommand, newCareer, type Command, type GameState } from './sim'
import {
  loadSlots,
  preferredSlot,
  rememberSlot,
  restore,
  storeSlot,
  type SaveSlot,
  type Slot,
} from './storage'

export function useCareer(announce: (message: string, failed?: boolean) => void) {
  const [state, setState] = useState<GameState | null>(null)
  const [slot, setSlot] = useState<Slot>(preferredSlot)
  const [slots, setSlots] = useState<SaveSlot[]>([])
  const [saving, setSaving] = useState('Opening career…')
  const [saveError, setSaveError] = useState('')
  const queue = useRef(Promise.resolve())
  const current = useRef<GameState | null>(null)
  const cursor = useRef({ id: slot, stamp: 0 })
  const sequence = useRef(0)
  const lock = useRef(false)
  const active = (next: GameState) => {
    current.current = next
    setState(next)
  }
  const persist = useCallback((next: GameState) => {
    const target = cursor.current
    const token = ++sequence.current
    setSaving('Saving…')
    queue.current = queue.current.then(async () => {
      try {
        const record = await storeSlot(target.id, target.stamp, next)
        target.stamp = record.stamp
        setSlots((old) => [...old.filter((s) => s.id !== target.id), record])
        if (sequence.current === token) {
          setSaving('Saved locally')
          setSaveError('')
        }
      } catch (e) {
        setSaving('Save needs attention')
        setSaveError(
          e instanceof Error ? e.message : 'Storage is unavailable. Export your career in Settings.',
        )
      }
    })
    return queue.current
  }, [])
  useEffect(() => {
    let live = true
    const start = async () => {
      try {
        const all = await loadSlots()
        if (!live) return
        setSlots(all)
        const record = all.find((s) => s.id === cursor.current.id)
        if (record) {
          cursor.current.stamp = record.stamp
          const restored = restore(record)
          active(restored)
          setSaving('Saved locally')
          if (restored === record.previous) announce('Recovered the previous saved week.')
        } else {
          const next = newCareer()
          active(next)
          void persist(next)
        }
      } catch (e) {
        if (!live) return
        active(newCareer())
        cursor.current.stamp = -1
        setSaving('Save needs attention')
        setSaveError(
          e instanceof Error ? e.message : 'Browser storage is unavailable. Export your career in Settings.',
        )
      }
    }
    void start()
    return () => {
      live = false
    }
  }, [announce, persist])
  const act = (cmd: Command) => {
    if (!current.current || lock.current) return false
    const result = applyCommand(current.current, cmd)
    const event =
      result.ok && cmd.type === 'ADVANCE_WEEK' && result.state.notices.at(-1)?.week === result.state.weekIndex
        ? result.state.notices.at(-1)?.text
        : undefined
    announce(event ?? result.message, !result.ok)
    if (!result.ok) return false
    active(result.state)
    void persist(result.state)
    return true
  }
  const select = async (id: Slot, replacement?: GameState) => {
    if (lock.current) return false
    lock.current = true
    try {
      await queue.current
      const all = await loadSlots()
      const record = all.find((r) => r.id === id)
      const known = slots.find((r) => r.id === id)
      if (
        replacement &&
        record &&
        record.stamp !== (id === cursor.current.id ? cursor.current.stamp : known?.stamp)
      ) {
        setSlots(all)
        throw new Error('This slot changed in another tab. Review its latest save before replacing it.')
      }
      const next = replacement ?? (record ? restore(record) : newCareer())
      let updated = record
      if (replacement || !record) updated = await storeSlot(id, record?.stamp ?? 0, next)
      cursor.current = { id, stamp: updated!.stamp }
      setSlot(id)
      setSlots([...all.filter((r) => r.id !== id), updated!])
      rememberSlot(id)
      active(next)
      setSaveError('')
      setSaving('Saved locally')
      return true
    } catch (e) {
      const message = e instanceof Error ? e.message : 'The career could not be opened.'
      setSaveError(message)
      announce(message, true)
      return false
    } finally {
      lock.current = false
    }
  }
  return {
    state,
    act,
    slot,
    slots,
    saving,
    saveError,
    select,
    save: () => current.current && persist(current.current),
  }
}
