import { useMutation } from '@tanstack/react-query'

import { CheckMark } from '@/components/icons.tsx'
import { Button } from '@/components/ui/button.tsx'
import { deleteWornMutation, saveWornMutation } from '@/data/worn.ts'
import type { Look } from '@/domain/plan.ts'
import { isWornOn, wornOutfitOf, type WornOutfit } from '@/domain/worn.ts'
import { copy } from '@/lib/copy.ts'

type WearButtonProps = { look: Look; today: string; worn: readonly WornOutfit[] }

/** Saves the outfit in the history, and takes it out again. */
export function WearButton({ look, today, worn }: WearButtonProps) {
  const saving = useMutation(saveWornMutation)
  const removing = useMutation(deleteWornMutation)
  const isWorn = isWornOn(today, look, worn)

  return (
    <Button
      variant="secondary"
      aria-label={isWorn ? copy.outfit.undoWear : undefined}
      disabled={saving.isPending || removing.isPending}
      onClick={() => (isWorn ? removing : saving).mutate(wornOutfitOf(look, today))}
      className="ml-auto pr-5 pl-3"
    >
      <CheckMark isOn={isWorn} />
      {isWorn ? copy.outfit.worn : copy.outfit.wear}
    </Button>
  )
}
