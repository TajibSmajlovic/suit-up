import { useMutation } from '@tanstack/react-query'
import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useState } from 'react'

import { BackLink } from '@/components/back-link.tsx'
import { Button } from '@/components/ui/button.tsx'
import { Sheet } from '@/components/ui/sheet.tsx'
import { showToast } from '@/components/ui/toaster.tsx'
import { deleteWardrobeMutation, saveWardrobeMutation } from '@/data/wardrobes.ts'
import type { WardrobeId } from '@/domain/item.ts'
import type { Wardrobe } from '@/domain/wardrobe.ts'
import { WardrobeForm } from '@/features/wardrobe/wardrobe-form.tsx'
import { WardrobeOptions } from '@/features/wardrobe/wardrobe-options.tsx'
import { copy, pageTitle } from '@/lib/copy.ts'
import { leaveTo } from '@/lib/leave-to.ts'

import { loadWardrobe, useWardrobe } from '../-use-wardrobe.ts'

export const Route = createFileRoute('/wardrobe/edit')({
  loader: loadWardrobe,
  head: () => ({ meta: [{ title: pageTitle(copy.wardrobes.editTitle) }] }),
  component: EditWardrobeScreen,
})

/** Changes the open wardrobe. */
function EditWardrobeScreen() {
  const { wardrobes, chosen, items, allItems } = useWardrobe()
  const [wardrobe] = useState(chosen)
  const [asksWhere, setAsksWhere] = useState(false)
  const router = useRouter()
  const saving = useMutation(saveWardrobeMutation)
  const deleting = useMutation(deleteWardrobeMutation)

  const others = wardrobes.filter(({ id }) => id !== wardrobe.id)
  const [firstOther] = others

  function save(changes: Partial<Wardrobe>) {
    saving.mutate(
      { wardrobe: { ...wardrobe, ...changes } },
      { onSuccess: () => leaveTo(router, { to: '/wardrobe' }) },
    )
  }

  function deleteWithUndo(moveItemsTo: WardrobeId) {
    setAsksWhere(false)
    deleting.mutate(
      { id: wardrobe.id, moveItemsTo },
      {
        onSuccess: (itemIds) => {
          leaveTo(router, { to: '/wardrobe' })
          showToast(copy.wardrobes.deleted(wardrobe.name), {
            label: copy.undo,
            onPress: () => saving.mutate({ wardrobe, itemIds }),
          })
        },
      },
    )
  }

  return (
    <>
      <BackLink to="/wardrobe">{copy.nav.wardrobe}</BackLink>
      <h1 className="text-title">{copy.wardrobes.editTitle}</h1>
      <WardrobeForm draft={wardrobe} isSaving={saving.isPending} onSave={save} />
      {firstOther && (
        <Button
          variant="ghost"
          className="mt-1 w-full"
          disabled={deleting.isPending}
          onClick={() => (items.length > 0 ? setAsksWhere(true) : deleteWithUndo(firstOther.id))}
        >
          {copy.wardrobes.delete}
        </Button>
      )}
      <Sheet
        title={copy.wardrobes.deleteTitle(wardrobe.name)}
        text={copy.wardrobes.deleteText(items.length)}
        isOpen={asksWhere}
        onOpenChange={setAsksWhere}
      >
        <WardrobeOptions
          wardrobes={others}
          items={allItems}
          onPress={({ id }) => deleteWithUndo(id)}
        />
      </Sheet>
    </>
  )
}
