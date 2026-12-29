import { useMutation } from '@tanstack/react-query'
import { Link, createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'

import { BackLink } from '@/components/back-link.tsx'
import { OpenBelowIcon } from '@/components/icons.tsx'
import { BottomActions, EmptyState } from '@/components/screen.tsx'
import { Button, buttonVariants } from '@/components/ui/button.tsx'
import { Sheet } from '@/components/ui/sheet.tsx'
import { showToast } from '@/components/ui/toaster.tsx'
import { saveItemsMutation } from '@/data/items.ts'
import type { OpenReview } from '@/data/package.ts'
import { chooseWardrobeMutation } from '@/data/wardrobes.ts'
import type { ItemDraft } from '@/domain/item-draft.ts'
import type { WardrobeId } from '@/domain/item.ts'
import {
  acceptChanges,
  draftToSave,
  nextStep,
  sendTo,
  updateItem,
  type ReviewStep,
} from '@/domain/review.ts'
import { ReviewList } from '@/features/import/review-list.tsx'
import { DraftDrawing } from '@/features/wardrobe/item-picture.tsx'
import { WardrobeOptions } from '@/features/wardrobe/wardrobe-options.tsx'
import { copy, pageTitle } from '@/lib/copy.ts'

import { loadReview, useReview } from '../-hooks/use-review.ts'
import { useWardrobe } from '../../-hooks/use-wardrobe.ts'

export const Route = createFileRoute('/add/review/')({
  loader: loadReview,
  head: ({ loaderData }) => ({
    meta: [{ title: pageTitle(copy.review.title(loaderData?.items.length ?? 0)) }],
  }),
  component: ReviewScreen,
})

function ReviewScreen() {
  const { review } = useReview()
  if (!review) return null

  return (
    <>
      <BackLink to="/add">{copy.nav.add}</BackLink>
      {review.items.length > 0 ? <OpenItems review={review} /> : <Finished />}
    </>
  )
}

function OpenItems({ review }: { review: OpenReview }) {
  const { wardrobes, allItems } = useWardrobe()
  const { changeReview } = useReview()
  const saving = useMutation(saveItemsMutation)
  const { mutateAsync: openWardrobe } = useMutation(chooseWardrobeMutation)
  const navigate = Route.useNavigate()

  const entries = review.items.map((item) => ({
    draft: draftToSave(item, allItems),
    step: nextStep(item, allItems),
  }))
  const ready = entries.flatMap(({ step }) => (step.kind === 'ready' ? [step.item] : []))
  const nameOf = (id: string) => wardrobes.find((wardrobe) => wardrobe.id === id)?.name

  function noteOf(draft: ItemDraft) {
    if (allItems.some(({ id }) => id === draft.id)) return copy.review.replaces
    const place = draft.wardrobeId === review.wardrobeId ? undefined : nameOf(draft.wardrobeId)

    return place && copy.item.wardrobe(place)
  }

  function save() {
    const savedIds = new Set(ready.map(({ id }) => id))
    const isFinished = ready.length === entries.length

    saving.mutate(
      { items: ready, newPictures: review.pictures },
      {
        onSuccess: async () => {
          if (isFinished) {
            await openWardrobe(review.wardrobeId)
            await navigate({ to: '/wardrobe' })
          }
          changeReview((current) =>
            isFinished
              ? null
              : { ...current, items: current.items.filter(({ draft }) => !savedIds.has(draft.id)) },
          )
          showToast(copy.review.saved(ready.length))
        },
      },
    )
  }

  return (
    <>
      <h1 className="text-title">{copy.review.title(entries.length)}</h1>
      <Summary steps={entries.map(({ step }) => step)} skipped={review.skipped} />
      {wardrobes.length > 1 && (
        <Destination
          chosenId={review.wardrobeId}
          onChoose={(id) => changeReview((current) => sendTo(id, current, allItems))}
        />
      )}
      <ReviewList
        entries={entries.map(({ draft, step }) => ({
          draft,
          step,
          // While it waits for an answer, its row says how it differs.
          note: step.kind === 'changed' ? undefined : noteOf(draft),
          picture: draft.drawingId && (
            <DraftDrawing
              imageId={draft.drawingId}
              newPictures={review.pictures}
              growsWith={draft.id}
            />
          ),
        }))}
        onTakeAll={() => changeReview((current) => acceptChanges(current, allItems))}
        onConfirm={(id) =>
          changeReview((current) => updateItem(current, id, (item) => ({ ...item, unsure: [] })))
        }
      />
      {ready.length > 0 && (
        <BottomActions>
          <Button className="h-14 w-full" disabled={saving.isPending} onClick={save}>
            {copy.review.save(ready.length)}
          </Button>
        </BottomActions>
      )}
    </>
  )
}

/** What is in the package, one sentence for each thing worth knowing. */
function Summary({ steps, skipped }: { steps: readonly ReviewStep[]; skipped: number }) {
  const questions = steps.filter(({ kind }) => kind === 'alike' || kind === 'changed').length
  const incomplete = steps.filter(({ kind }) => kind === 'incomplete').length
  const unsure = steps.filter((step) => step.kind === 'ready' && step.unsure.length > 0).length
  const sentences = [
    questions > 0 && copy.review.questions(questions),
    incomplete > 0 && copy.review.incomplete(incomplete),
    unsure > 0 && copy.review.unsure(unsure),
    skipped > 0 && copy.review.skipped(skipped),
  ].filter((sentence) => sentence !== false)

  return (
    <ul className="mt-1 text-pretty text-muted-foreground">
      {sentences.map((sentence) => (
        <li key={sentence}>{sentence}</li>
      ))}
    </ul>
  )
}

type DestinationProps = { chosenId: WardrobeId; onChoose: (id: WardrobeId) => void }

function Destination({ chosenId, onChoose }: DestinationProps) {
  const { wardrobes, allItems } = useWardrobe()
  const [isOpen, setIsOpen] = useState(false)
  const name = wardrobes.find(({ id }) => id === chosenId)?.name ?? ''

  return (
    <>
      <button
        type="button"
        aria-label={copy.review.changeDestination(name)}
        onClick={() => setIsOpen(true)}
        className="-mx-2 mt-4 flex min-h-14 w-[calc(100%+1rem)] press items-center justify-between gap-4 rounded-3xl bg-card px-5 py-2 text-left"
      >
        <span className="shrink-0 text-muted-foreground">{copy.review.destination}</span>
        <span className="flex min-w-0 items-center gap-1.5 font-semibold wrap-anywhere">
          {name}
          <OpenBelowIcon />
        </span>
      </button>
      <Sheet title={copy.review.destination} isOpen={isOpen} onOpenChange={setIsOpen}>
        <WardrobeOptions
          wardrobes={wardrobes}
          items={allItems}
          chosenId={chosenId}
          onPress={({ id }) => {
            setIsOpen(false)
            onChoose(id)
          }}
        />
      </Sheet>
    </>
  )
}

function Finished() {
  return (
    <EmptyState
      title={copy.review.done.title}
      text={copy.review.done.text}
      action={
        <Link to="/wardrobe" className={buttonVariants()}>
          {copy.review.done.action}
        </Link>
      }
    />
  )
}
