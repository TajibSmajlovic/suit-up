import { useMutation } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'

import { BackLink } from '@/components/back-link.tsx'
import { saveItemsMutation } from '@/data/items.ts'
import { ItemDetails } from '@/features/wardrobe/item-details.tsx'
import { copy } from '@/lib/copy.ts'

import { useWardrobe } from '../../-use-wardrobe.ts'
import { useItem } from './-use-item.ts'

export const Route = createFileRoute('/wardrobe/$itemId/')({ component: ItemScreen })

function ItemScreen() {
  const item = useItem()
  const { wardrobes } = useWardrobe()
  const { mutate: save } = useMutation(saveItemsMutation)
  const place =
    wardrobes.length > 1 ? wardrobes.find(({ id }) => id === item.wardrobeId)?.name : undefined

  return (
    <>
      <BackLink to="/wardrobe">{copy.nav.wardrobe}</BackLink>
      <ItemDetails
        item={item}
        place={place}
        onStatusChange={(status) => save({ items: [{ ...item, status }] })}
      />
    </>
  )
}
