import { useRef, useState, type SubmitEvent } from 'react'

import { Button } from '@/components/ui/button.tsx'
import type { Wardrobe } from '@/domain/wardrobe.ts'
import { copy } from '@/lib/copy.ts'

import { PlaceField } from './place-field.tsx'
import { TextField } from './property-field.tsx'

type Draft = Pick<Wardrobe, 'name' | 'place'>

type WardrobeFormProps = {
  /** What to start with. */
  draft?: Draft
  isSaving: boolean
  onSave: (draft: Draft) => void
}

export function WardrobeForm({ draft, isSaving, onSave }: WardrobeFormProps) {
  const [name, setName] = useState(draft?.name ?? '')
  const [place, setPlace] = useState(draft?.place)
  const input = useRef<HTMLInputElement>(null)
  const isMissing = name.trim() === ''

  function submit(event: SubmitEvent) {
    event.preventDefault()

    if (isMissing) input.current?.focus()
    else onSave({ name: name.trim(), place })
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
      <PlaceField place={place} onChange={setPlace} />
      <Button type="submit" disabled={isSaving} className="mt-5 h-14 w-full">
        {isMissing ? copy.wardrobes.enterName : copy.itemForm.save}
      </Button>
    </form>
  )
}
