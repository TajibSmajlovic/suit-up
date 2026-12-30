import { useMutation } from '@tanstack/react-query'

import { CheckMark } from '@/components/icons.tsx'
import { Button } from '@/components/ui/button.tsx'
import { deleteWornMutation, saveWornMutation } from '@/data/worn.ts'
import type { Moment } from '@/domain/moment.ts'
import type { Look } from '@/domain/plan.ts'
import { isWornOn, wornOutfitOf, type WornOutfit } from '@/domain/worn.ts'
import { copy } from '@/lib/copy.ts'

type WearButtonProps = { look: Look; moment: Moment; worn: readonly WornOutfit[] }

/** Saves the outfit in the history, and takes it out again. */
export function WearButton({ look, moment, worn }: WearButtonProps) {
  const saving = useMutation(saveWornMutation)
  const removing = useMutation(deleteWornMutation)
  const isWorn = isWornOn(moment, look, worn)

  return (
    <Button
      variant="ghost"
      size="stacked"
      aria-label={isWorn ? copy.outfit.undoWear : undefined}
      disabled={saving.isPending || removing.isPending}
      onClick={() => (isWorn ? removing : saving).mutate(wornOutfitOf(look, moment))}
    >
      <CheckMark isOn={isWorn} />
      {isWorn ? copy.outfit.worn : copy.outfit.wear}
    </Button>
  )
}
