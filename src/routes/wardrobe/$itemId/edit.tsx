import { useMutation } from '@tanstack/react-query'
import { createFileRoute, useRouter } from '@tanstack/react-router'

import { BackLink } from '@/components/back-link.tsx'
import { Button } from '@/components/ui/button.tsx'
import { showToast } from '@/components/ui/toaster.tsx'
import { deleteItemMutation, saveItemsMutation, type Pictures } from '@/data/items.ts'
import type { Item } from '@/domain/item.ts'
import { ItemForm } from '@/features/wardrobe/item-form.tsx'
import { copy, pageTitle } from '@/lib/copy.ts'
import { leaveTo } from '@/lib/leave-to.ts'

import { useWardrobe } from '../../-hooks/use-wardrobe.ts'
import { useItem } from './-hooks/use-item.ts'

export const Route = createFileRoute('/wardrobe/$itemId/edit')({
  head: () => ({ meta: [{ title: pageTitle(copy.itemForm.editTitle) }] }),
  component: EditItemScreen,
})

function EditItemScreen() {
  const item = useItem()
  const { wardrobes } = useWardrobe()
  const router = useRouter()
  const saving = useMutation(saveItemsMutation)
  const deleting = useMutation(deleteItemMutation)
  const itemScreen = { to: '/wardrobe/$itemId', params: { itemId: item.id } } as const

  function save(changed: Item, newPictures: Pictures) {
    saving.mutate(
      { items: [changed], newPictures },
      { onSuccess: () => leaveTo(router, itemScreen, { ignoreBlocker: true }) },
    )
  }

  function deleteWithUndo() {
    deleting.mutate(item, {
      onSuccess: (pictures) => {
        leaveTo(router, { to: '/wardrobe' }, { ignoreBlocker: true })
        showToast(copy.item.deleted(item.name), {
          label: copy.undo,
          onPress: () => saving.mutate({ items: [item], newPictures: pictures }),
        })
      },
    })
  }

  return (
    <>
      <BackLink {...itemScreen}>{copy.back}</BackLink>
      <h1 className="text-title">{copy.itemForm.editTitle}</h1>
      <p className="mt-0.5 text-muted-foreground">{copy.itemForm.editText}</p>
      <ItemForm start={item} wardrobes={wardrobes} isSaving={saving.isPending} onSave={save} />
      <Button
        variant="ghost"
        className="relative mt-1 w-full"
        disabled={deleting.isPending}
        onClick={deleteWithUndo}
      >
        {copy.itemForm.delete}
      </Button>
    </>
  )
}
