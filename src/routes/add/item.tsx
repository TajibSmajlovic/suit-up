import { useMutation } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'

import { BackLink } from '@/components/back-link.tsx'
import { saveItemsMutation, type Pictures } from '@/data/items.ts'
import { newItemDraft } from '@/domain/item-draft.ts'
import { itemIdSchema, type Item } from '@/domain/item.ts'
import { ItemForm } from '@/features/wardrobe/item-form.tsx'
import { copy, pageTitle } from '@/lib/copy.ts'

import { loadWardrobe, useWardrobe } from '../-use-wardrobe.ts'

export const Route = createFileRoute('/add/item')({
  loader: loadWardrobe,
  head: () => ({ meta: [{ title: pageTitle(copy.itemForm.enterTitle) }] }),
  component: EnterItemScreen,
})

function EnterItemScreen() {
  const { wardrobes, chosen } = useWardrobe()
  const [start] = useState(() => newItemDraft(itemIdSchema.parse(crypto.randomUUID()), chosen.id))
  const { mutate, isPending } = useMutation(saveItemsMutation)
  const navigate = Route.useNavigate()

  function save(item: Item, newPictures: Pictures) {
    mutate(
      { items: [item], newPictures },
      {
        onSuccess: () =>
          void navigate({
            to: '/wardrobe/$itemId',
            params: { itemId: item.id },
            replace: true,
            ignoreBlocker: true,
          }),
      },
    )
  }

  return (
    <>
      <BackLink to="/add">{copy.nav.add}</BackLink>
      <h1 className="text-title">{copy.itemForm.enterTitle}</h1>
      <p className="mt-0.5 text-muted-foreground">{copy.itemForm.enterText}</p>
      <ItemForm start={start} wardrobes={wardrobes} isSaving={isPending} onSave={save} />
    </>
  )
}
