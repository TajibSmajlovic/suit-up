import { useState } from 'react'

import { CheckIcon } from '@/components/icons.tsx'
import { Button } from '@/components/ui/button.tsx'
import type { ItemId } from '@/domain/item.ts'
import { piecesOf } from '@/domain/outfit.ts'
import type { Look } from '@/domain/plan.ts'
import { favoriteOf, samePieces, type PreferenceChange } from '@/domain/preferences.ts'
import { toggle } from '@/domain/wardrobe.ts'
import { copy } from '@/lib/copy.ts'

type Props = {
  pairing: boolean
  onPairing: (choosing: boolean) => void
  look: Look
  isPending: boolean
  onChange: (change: PreferenceChange) => void
}

export function OutfitPreferences({ look, isPending, onChange, pairing, onPairing }: Props) {
  const [chosen, setChosen] = useState<ItemId[]>([])
  const { outfit, accessories, situation } = look
  const favorite = favoriteOf(outfit)
  const saved = situation.preferences?.favorites.some((entry) => samePieces(entry, favorite))
  const text = copy.preferences
  const items = [...piecesOf(outfit), ...accessories]
  const selected = items.filter((item) => chosen.includes(item.id))
  const [one, two] = selected

  if (!pairing)
    return (
      <div className="mt-4">
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            className="grow px-3 text-sm"
            disabled={isPending}
            aria-pressed={!!saved}
            onClick={() => onChange({ favorite, enabled: !saved })}
          >
            {saved ? text.unfavorite : text.favorite}
          </Button>
          <Button
            variant="secondary"
            className="grow px-3 text-sm"
            disabled={isPending}
            onClick={() => onPairing(true)}
          >
            {text.avoid}
          </Button>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">{text.manage}</p>
      </div>
    )

  return (
    <fieldset className="mt-4" disabled={isPending}>
      <legend className="font-semibold">{text.pick}</legend>
      <ul className="mt-2 grid grid-cols-2 gap-2">
        {items.map((item) => {
          const checked = chosen.includes(item.id)
          return (
            <li key={item.id}>
              <button
                type="button"
                aria-pressed={checked}
                disabled={!checked && selected.length === 2}
                onClick={() => setChosen(toggle(chosen, item.id) ?? [])}
                className="flex h-full min-h-12 w-full press items-center justify-center gap-1 rounded-2xl bg-card px-2 py-2 text-sm font-semibold wrap-anywhere disabled:opacity-50 aria-pressed:bg-primary aria-pressed:text-primary-foreground"
              >
                {checked && (
                  <span className="shrink-0" aria-hidden>
                    <CheckIcon />
                  </span>
                )}
                <span className="min-w-0">{item.name}</span>
              </button>
            </li>
          )
        })}
      </ul>
      <div className="mt-3 flex gap-2">
        <Button variant="ghost" onClick={() => onPairing(false)}>
          {text.cancel}
        </Button>
        <Button
          className="grow"
          disabled={!one || !two}
          onClick={() => {
            if (one && two) onChange({ exclude: [one.id, two.id], enabled: true })
          }}
        >
          {text.apply}
        </Button>
      </div>
    </fieldset>
  )
}
