import { useMutation } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'

import { BackLink } from '@/components/back-link.tsx'
import { saveItemMutation, type Pictures } from '@/data/wardrobe.ts'
import { newItemDraft } from '@/domain/item-draft.ts'
import { itemIdSchema, type Item } from '@/domain/item.ts'
import { ItemForm } from '@/features/wardrobe/item-form.tsx'
import { copy, pageTitle } from '@/lib/copy.ts'

export const Route = createFileRoute('/add/item')({
  head: () => ({ meta: [{ title: pageTitle(copy.itemForm.enterTitle) }] }),
  component: EnterItemScreen,
})

function EnterItemScreen() {
  const [start] = useState(() => newItemDraft(itemIdSchema.parse(crypto.randomUUID())))
  const { mutate, isPending } = useMutation(saveItemMutation)
  const navigate = Route.useNavigate()

  function save(item: Item, newPictures: Pictures) {
    mutate(
      { item, newPictures },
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
      <ItemForm start={start} isSaving={isPending} onSave={save} />
    </>
  )
}
