import { useMutation } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'

import { BackLink } from '@/components/back-link.tsx'
import { saveItemsMutation, type Pictures } from '@/data/items.ts'
import { imageIdSchema, itemIdSchema, type Item } from '@/domain/item.ts'
import type { Description } from '@/domain/package.ts'
import type { ImportedItem } from '@/domain/review.ts'
import { AiSteps } from '@/features/import/ai-steps.tsx'
import { checkText } from '@/features/import/check-text.ts'
import { ItemForm } from '@/features/wardrobe/item-form.tsx'
import { copy, pageTitle } from '@/lib/copy.ts'

import { useWardrobe } from '../-hooks/use-wardrobe.ts'

export const Route = createFileRoute('/add/ai')({
  head: () => ({ meta: [{ title: pageTitle(copy.ai.title) }] }),
  component: AiScreen,
})

type Answer = ImportedItem & { pictures: Pictures }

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
        {answer ? checkText(answer) : copy.ai.text}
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
