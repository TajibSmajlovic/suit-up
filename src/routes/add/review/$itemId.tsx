import { createFileRoute, redirect, useRouter } from '@tanstack/react-router'
import { useState } from 'react'

import { BackLink } from '@/components/back-link.tsx'
import { Button } from '@/components/ui/button.tsx'
import { showToast } from '@/components/ui/toaster.tsx'
import type { Pictures } from '@/data/items.ts'
import type { OpenReview } from '@/data/package.ts'
import type { ImageId } from '@/domain/item.ts'
import {
  acceptItem,
  correctItem,
  draftToSave,
  nextStep,
  openQuestions,
  undoItem,
  updateItem,
  type ReviewedItem,
} from '@/domain/review.ts'
import { ItemComparison } from '@/features/import/item-comparison.tsx'
import { ItemForm } from '@/features/wardrobe/item-form.tsx'
import { DraftDrawing } from '@/features/wardrobe/item-picture.tsx'
import { copy, pageTitle } from '@/lib/copy.ts'
import { leaveTo } from '@/lib/leave-to.ts'

import { loadReview, useReview } from '../-hooks/use-review.ts'
import { useWardrobe } from '../../-hooks/use-wardrobe.ts'

export const Route = createFileRoute('/add/review/$itemId')({
  loader: ({ context, params }) => {
    const { items } = loadReview({ context })
    if (!items.some(({ draft }) => draft.id === params.itemId)) {
      throw redirect({ to: '/add/review', replace: true })
    }
  },
  head: () => ({ meta: [{ title: pageTitle(copy.review.checkTitle) }] }),
  component: ReviewItemScreen,
})

function ReviewItemScreen() {
  const { itemId } = Route.useParams()
  const { review } = useReview()
  // An answer can take the item off the review, and the screen shows it until it has closed.
  const [opened] = useState(review)
  const item = opened?.items.find(({ draft }) => draft.id === itemId)

  return opened && item && <OpenItem review={opened} item={item} />
}

function OpenItem({ review, item }: { review: OpenReview; item: ReviewedItem }) {
  const { wardrobes, allItems } = useWardrobe()
  const { changeReview } = useReview()
  const router = useRouter()
  const { unsure } = item
  const draft = draftToSave(item, allItems)
  const owned = allItems.find(({ id }) => id === draft.id)
  const step = nextStep(item, allItems)
  const leave = () => leaveTo(router, { to: '/add/review' }, { ignoreBlocker: true })

  function answer(accepted: ReviewedItem, pictures?: Pictures) {
    changeReview((current) => ({
      ...updateItem(current, draft.id, () => accepted),
      pictures: pictures ?? review.pictures,
    }))
    leave()
  }

  function leaveOut(message: string) {
    changeReview((current) => updateItem(current, draft.id, () => undefined))
    leave()
    showToast(message, {
      label: copy.undo,
      onPress: () => changeReview((current) => undoItem(current, draft.id, review)),
    })
  }

  const picture = (imageId: ImageId | undefined, growsWith?: string) =>
    imageId && (
      <DraftDrawing imageId={imageId} newPictures={review.pictures} growsWith={growsWith} />
    )

  if (step.kind === 'alike' || step.kind === 'changed') {
    const { current } = step
    const place = wardrobes.find(({ id }) => id === current.wardrobeId)?.name

    return (
      <>
        <BackLink to="/add/review">{copy.review.back}</BackLink>
        <ItemComparison
          step={step}
          packaged={draft}
          place={wardrobes.length > 1 && place ? copy.item.wardrobe(place) : undefined}
          pictures={{
            yours: picture(current.drawingId),
            packaged: picture(draft.drawingId ?? current.drawingId, draft.id),
          }}
          onKeep={() =>
            leaveOut(
              step.kind === 'alike'
                ? copy.review.leftOut(draft.name ?? '')
                : copy.comparison.kept(current.name),
            )
          }
          onAccept={() => answer(acceptItem(item, current))}
        />
      </>
    )
  }

  // A change that was taken from the package can still be turned down until it is saved.
  const isTaken = owned !== undefined && item.accepted !== undefined
  const questions = openQuestions({ draft, unsure }).length
  const subtitle =
    step.kind === 'incomplete'
      ? copy.review.completeText
      : questions > 0 && copy.review.checkText(questions)

  return (
    <>
      <BackLink to="/add/review">{copy.review.back}</BackLink>
      <h1 className="text-title">{copy.review.checkTitle}</h1>
      {subtitle && <p className="mt-0.5 text-pretty text-muted-foreground">{subtitle}</p>}
      {isTaken && (
        <Button
          variant="secondary"
          className="mt-3 w-full"
          onClick={() => leaveOut(copy.comparison.kept(owned.name))}
        >
          {copy.comparison.keep}
        </Button>
      )}
      <ItemForm
        start={draft}
        startPictures={review.pictures}
        unsure={unsure}
        // An import never moves an item that is already in a wardrobe.
        wardrobes={owned ? [] : wardrobes}
        isSaving={false}
        saveText={copy.review.confirm}
        onSave={(corrected, pictures) => answer(correctItem(corrected, owned), pictures)}
      />
      {!isTaken && (
        <Button
          variant="ghost"
          className="relative mt-1 w-full"
          onClick={() => leaveOut(copy.review.leftOut(draft.name ?? ''))}
        >
          {copy.review.leaveOut}
        </Button>
      )}
    </>
  )
}
