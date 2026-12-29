import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'

import { Button } from '@/components/ui/button.tsx'
import { saveWardrobeMutation } from '@/data/wardrobes.ts'
import type { Wardrobe } from '@/domain/wardrobe.ts'
import { copy } from '@/lib/copy.ts'

import { PlaceSheet } from './place-sheet.tsx'

export function ChoosePlace({ wardrobe }: { wardrobe: Wardrobe }) {
  const [isChoosing, setIsChoosing] = useState(false)
  const { mutate, isPending } = useMutation(saveWardrobeMutation)

  return (
    <>
      <p className="mt-0.5 text-pretty wrap-anywhere text-muted-foreground">
        {copy.today.noPlace(wardrobe.name)}
      </p>
      <Button
        variant="secondary"
        disabled={isPending}
        onClick={() => setIsChoosing(true)}
        className="mt-3 self-start"
      >
        {copy.today.choosePlace}
      </Button>
      <PlaceSheet
        isOpen={isChoosing}
        onOpenChange={setIsChoosing}
        onChoose={(place) => mutate({ wardrobe: { ...wardrobe, place } })}
      />
    </>
  )
}
