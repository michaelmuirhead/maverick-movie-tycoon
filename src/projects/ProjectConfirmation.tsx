import { useState } from 'react'
import { Check } from 'lucide-react'
import { applyCommand, type Command, type GameState } from '../sim'
import { Dialog } from '../ui'
import type { Confirmation } from './ProjectOperations'

export default function ProjectConfirmation({
  state,
  act,
  confirmation,
  close,
}: {
  state: GameState
  act: (command: Command) => boolean
  confirmation: Confirmation
  close: () => void
}) {
  const [error, setError] = useState('')
  return (
    <Dialog title={confirmation.title} onClose={close}>
      <div className="stack">
        <p className="subtle">{confirmation.description}</p>
        {confirmation.cost && <strong>{confirmation.cost}</strong>}
        {error && (
          <p role="alert" className="notice-warning">
            {error}
          </p>
        )}
        <div className="dialog-actions">
          <button className="button" onClick={close}>
            Cancel
          </button>
          <button
            className="button primary"
            onClick={() => {
              if (act(confirmation.command)) close()
              else {
                const result = applyCommand(state, confirmation.command)
                setError(result.ok ? 'Open career settings to check the save status.' : result.message)
              }
            }}
          >
            <Check size={16} />
            {confirmation.button}
          </button>
        </div>
      </div>
    </Dialog>
  )
}
