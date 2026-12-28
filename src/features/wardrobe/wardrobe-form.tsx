import { useRef, useState, type SubmitEvent } from 'react'

import { Button } from '@/components/ui/button.tsx'
import { copy } from '@/lib/copy.ts'

import { TextField } from './property-field.tsx'

type WardrobeFormProps = {
  /** The name to start with. */
  name?: string
  isSaving: boolean
  onSave: (name: string) => void
}

export function WardrobeForm({ name: startName = '', isSaving, onSave }: WardrobeFormProps) {
  const [name, setName] = useState(startName)
  const input = useRef<HTMLInputElement>(null)
  const isMissing = name.trim() === ''

  function submit(event: SubmitEvent) {
    event.preventDefault()

    if (isMissing) input.current?.focus()
    else onSave(name.trim())
  }

  return (
    <form onSubmit={submit} className="mt-4">
      <TextField
        ref={input}
        label={copy.wardrobes.name}
        value={name}
        maxLength={40}
        placeholder={copy.wardrobes.enterName}
        enterKeyHint="done"
        onChange={(event) => setName(event.target.value)}
      />
      <Button type="submit" disabled={isSaving} className="mt-5 h-14 w-full">
        {isMissing ? copy.wardrobes.enterName : copy.itemForm.save}
      </Button>
    </form>
  )
}
