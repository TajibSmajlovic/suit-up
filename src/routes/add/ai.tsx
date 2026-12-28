import { useMutation } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'

import { BackLink } from '@/components/back-link.tsx'
import { saveItemsMutation, type Pictures } from '@/data/items.ts'
import type { ItemDraft } from '@/domain/item-draft.ts'
import { imageIdSchema, itemIdSchema, type Item } from '@/domain/item.ts'
import type { Description, DescribedProperty } from '@/domain/package.ts'
import { AiSteps } from '@/features/import/ai-steps.tsx'
import { ItemForm } from '@/features/wardrobe/item-form.tsx'
import { copy, pageTitle } from '@/lib/copy.ts'

import { loadWardrobe, useWardrobe } from '../-use-wardrobe.ts'

export const Route = createFileRoute('/add/ai')({
  loader: loadWardrobe,
  head: () => ({ meta: [{ title: pageTitle(copy.ai.title) }] }),
  component: AiScreen,
})

type Answer = { draft: ItemDraft; pictures: Pictures; unsure: readonly DescribedProperty[] }

function AiScreen() {
  const { wardrobes, chosen } = useWardrobe()
  const [answer, setAnswer] = useState<Answer>()
  const { mutate, isPending } = useMutation(saveItemsMutation)
  const navigate = Route.useNavigate()

  function open(drawing: Blob, { properties, unsure }: Description) {
    const drawingId = imageIdSchema.parse(crypto.randomUUID())
    const id = itemIdSchema.parse(crypto.randomUUID())

    setAnswer({
      draft: { ...properties, id, wardrobeId: chosen.id, status: 'clean', drawingId },
      pictures: new Map([[drawingId, drawing]]),
      unsure,
    })
    window.scrollTo(0, 0)
  }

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
      <h1 className="text-title">{answer ? copy.review.checkTitle : copy.ai.title}</h1>
      <p className="mt-0.5 text-pretty text-muted-foreground">
        {answer ? textAbout(answer.unsure) : copy.ai.text}
      </p>
      {answer ? (
        <ItemForm
          start={answer.draft}
          startPictures={answer.pictures}
          unsure={answer.unsure}
          wardrobes={wardrobes}
          isSaving={isPending}
          onSave={save}
        />
      ) : (
        <AiSteps onReady={open} />
      )}
    </>
  )
}

const textAbout = (unsure: readonly DescribedProperty[]) =>
  unsure.length > 0 ? copy.review.checkText(unsure.length) : copy.itemForm.editText
