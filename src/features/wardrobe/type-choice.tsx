import { ITEM_TYPES, isAccessorySlot, itemTypes, type ItemType } from '@/domain/item-types.ts'
import { copy } from '@/lib/copy.ts'

import { ChoicePills } from './choice-pills.tsx'

/** The sections of the wardrobe, but a hat is with the other accessories: alone it needs no heading. */
const GROUPS = Map.groupBy(itemTypes, (type) => {
  const { slot, section } = ITEM_TYPES[type]

  return isAccessorySlot(slot) ? 'accessories' : section
})

type TypeChoiceProps = { chosen: ItemType | undefined; onPress: (type: ItemType) => void }

export function TypeChoice({ chosen, onPress }: TypeChoiceProps) {
  return (
    <div className="flex flex-col gap-5">
      {[...GROUPS].map(([section, types]) => (
        <div key={section}>
          <h3 className="mb-2 text-sm text-muted-foreground">{copy.wardrobe.sections[section]}</h3>
          <ChoicePills
            options={types}
            names={copy.types}
            chosen={chosen ? [chosen] : []}
            onPress={onPress}
          />
        </div>
      ))}
    </div>
  )
}
