import { useMutation, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'

import { BackLink } from '@/components/back-link.tsx'
import { saveItemsMutation } from '@/data/items.ts'
import { wornQuery } from '@/data/worn.ts'
import { withGraphic } from '@/domain/item.ts'
import { lastWornOn } from '@/domain/worn.ts'
import { ItemDetails } from '@/features/wardrobe/item-details.tsx'
import { copy } from '@/lib/copy.ts'
import { dayOn, namePastDay } from '@/lib/days.ts'
import { useNow } from '@/lib/use-now.ts'

import { useWardrobe } from '../../-use-wardrobe.ts'
import { useItem } from './-use-item.ts'

export const Route = createFileRoute('/wardrobe/$itemId/')({ component: ItemScreen })

function ItemScreen() {
  const item = useItem()
  const { wardrobes } = useWardrobe()
  const { mutate: save } = useMutation(saveItemsMutation)
  const { data: worn } = useSuspenseQuery(wornQuery)
  const today = dayOn(useNow())
  const lastWorn = lastWornOn(item.id, worn)
  const place =
    wardrobes.length > 1 ? wardrobes.find(({ id }) => id === item.wardrobeId)?.name : undefined

  return (
    <>
      <BackLink to="/wardrobe">{copy.nav.wardrobe}</BackLink>
      <ItemDetails
        item={item}
        place={place}
        lastWorn={lastWorn && namePastDay(lastWorn, today)}
        onStatusChange={(status) => save({ items: [{ ...item, status }] })}
        onGraphicChange={(hasGraphic) => save({ items: [withGraphic(item, hasGraphic)] })}
      />
    </>
  )
}
