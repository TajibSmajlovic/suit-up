import { useMutation } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'

import { BackLink } from '@/components/back-link.tsx'
import { saveItemMutation } from '@/data/wardrobe.ts'
import { ItemDetails } from '@/features/wardrobe/item-details.tsx'
import { copy } from '@/lib/copy.ts'

import { useItem } from './-use-item.ts'

export const Route = createFileRoute('/wardrobe/$itemId/')({ component: ItemScreen })

function ItemScreen() {
  const item = useItem()
  const { mutate: save } = useMutation(saveItemMutation)

  return (
    <>
      <BackLink to="/wardrobe">{copy.nav.wardrobe}</BackLink>
      <ItemDetails item={item} onStatusChange={(status) => save({ item: { ...item, status } })} />
    </>
  )
}
