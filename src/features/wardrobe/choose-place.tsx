import { useMutation } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'

import { saveWardrobeMutation } from '@/data/wardrobes.ts'
import type { Wardrobe } from '@/domain/wardrobe.ts'

import { PlaceSheet } from './place-sheet.tsx'

type ChoosePlaceProps = { wardrobe: Wardrobe; className: string; children: ReactNode }

/** A button, with any content, that asks where the wardrobe is and saves the answer. */
export function ChoosePlace({ wardrobe, className, children }: ChoosePlaceProps) {
  const [isChoosing, setIsChoosing] = useState(false)
  const { mutate, isPending } = useMutation(saveWardrobeMutation)

  return (
    <>
      <button
        type="button"
        disabled={isPending}
        onClick={() => setIsChoosing(true)}
        className={className}
      >
        {children}
      </button>
      <PlaceSheet
        isOpen={isChoosing}
        onOpenChange={setIsChoosing}
        onChoose={(place) => mutate({ wardrobe: { ...wardrobe, place } })}
      />
    </>
  )
}
