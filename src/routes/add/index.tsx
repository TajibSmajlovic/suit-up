import { useMutation } from '@tanstack/react-query'
import { Link, createFileRoute } from '@tanstack/react-router'

import { Screen } from '@/components/screen.tsx'
import { buttonVariants } from '@/components/ui/button.tsx'
import { openPackageMutation, reviewQuery } from '@/data/package.ts'
import { PackageCard } from '@/features/import/package-card.tsx'
import { copy, pageTitle } from '@/lib/copy.ts'

import { loadWardrobe, useWardrobe } from '../-use-wardrobe.ts'
import { useReview } from './-use-review.ts'

export const Route = createFileRoute('/add/')({
  loader: ({ context }) =>
    Promise.all([loadWardrobe({ context }), context.queryClient.ensureQueryData(reviewQuery)]),
  head: () => ({ meta: [{ title: pageTitle(copy.add.title) }] }),
  component: AddScreen,
})

function AddScreen() {
  const { chosen } = useWardrobe()
  const { review } = useReview()
  const opening = useMutation(openPackageMutation)
  const navigate = Route.useNavigate()
  const waitingCount = review?.items.length ?? 0
  const other = buttonVariants({ variant: 'secondary', className: 'flex-1 px-4' })

  function cardState() {
    if (opening.isPending) return 'reading'
    if (opening.isSuccess && !opening.data) return 'unreadable'
    if (waitingCount > 0) return 'waiting'

    return opening.data ? 'nothing-new' : 'start'
  }

  return (
    <Screen title={copy.add.title}>
      <PackageCard
        state={cardState()}
        waitingCount={waitingCount}
        reviewLink={
          <Link to="/add/review" className={buttonVariants()}>
            {copy.add.waiting.open}
          </Link>
        }
        onChoose={(file) =>
          opening.mutate(
            { file, wardrobeId: chosen.id },
            {
              onSuccess: (opened) => {
                if (opened && opened.items.length > 0) void navigate({ to: '/add/review' })
              },
            },
          )
        }
      />
      <h2 className="mt-8 text-section">{copy.add.one}</h2>
      <div className="mt-3 flex flex-wrap gap-3">
        <Link to="/add/ai" className={other}>
          {copy.add.withAi}
        </Link>
        <Link to="/add/item" className={other}>
          {copy.add.enter}
        </Link>
      </div>
    </Screen>
  )
}
