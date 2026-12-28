import { useState } from 'react'

import type { Place } from '@/domain/place.ts'
import { copy } from '@/lib/copy.ts'

import { PlaceSheet } from './place-sheet.tsx'
import { FieldButton } from './property-field.tsx'

type PlaceFieldProps = { place: Place | undefined; onChange: (place: Place) => void }

export function PlaceField({ place, onChange }: PlaceFieldProps) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      <FieldButton
        label={copy.places.label}
        value={place && (place.name ?? copy.places.unnamed)}
        placeholder={copy.itemForm.choose}
        onClick={() => setIsOpen(true)}
      />
      <PlaceSheet isOpen={isOpen} onOpenChange={setIsOpen} onChoose={onChange} />
    </>
  )
}
