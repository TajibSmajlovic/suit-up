import { CheckIcon } from '@/components/icons.tsx'
import type { Item, WardrobeId } from '@/domain/item.ts'
import { itemsIn, type Wardrobe } from '@/domain/wardrobe.ts'
import { copy } from '@/lib/copy.ts'

type WardrobeOptionsProps = {
  wardrobes: readonly Wardrobe[]
  items: readonly Item[]
  chosenId?: WardrobeId
  onPress: (wardrobe: Wardrobe) => void
}

/** Every wardrobe with the number of its items. */
export function WardrobeOptions({ wardrobes, items, chosenId, onPress }: WardrobeOptionsProps) {
  return (
    <ul className="flex flex-col gap-2.5">
      {wardrobes.map((wardrobe) => (
        <li key={wardrobe.id}>
          <button
            type="button"
            aria-pressed={wardrobe.id === chosenId}
            onClick={() => onPress(wardrobe)}
            className="flex min-h-16 w-full press items-center justify-between gap-4 rounded-3xl bg-card px-5 py-2.5 text-left"
          >
            <span className="min-w-0">
              <span className="block font-semibold wrap-anywhere">{wardrobe.name}</span>
              <span className="block text-sm text-muted-foreground">
                {copy.wardrobes.count(itemsIn(wardrobe, items).length)}
              </span>
            </span>
            {wardrobe.id === chosenId && <CheckIcon />}
          </button>
        </li>
      ))}
    </ul>
  )
}
