import { useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { redirect } from '@tanstack/react-router'

import { reviewQuery, type OpenReview } from '@/data/package.ts'
import { replaceLostWardrobes } from '@/domain/review.ts'

import { useWardrobe, type LoaderContext } from '../../-hooks/use-wardrobe.ts'

/** The loader of every screen that shows a review. Without one, the way there starts at Add. */
export function loadReview({ context }: LoaderContext): OpenReview {
  const review = context.queryClient.getQueryData(reviewQuery.queryKey)
  if (!review) throw redirect({ to: '/add', replace: true })

  return review
}

export function useReview() {
  const client = useQueryClient()
  const { data: saved } = useSuspenseQuery(reviewQuery)
  const { wardrobes, chosen } = useWardrobe()
  // A wardrobe can be deleted on another screen while the review waits.
  const withWardrobes = (review: OpenReview) => replaceLostWardrobes(review, wardrobes, chosen.id)

  /** Works on the review as it is at that moment, because Undo calls it later. */
  function changeReview(change: (review: OpenReview) => OpenReview | null) {
    client.setQueryData(
      reviewQuery.queryKey,
      (current) => current && change(withWardrobes(current)),
    )
  }

  return { review: saved && withWardrobes(saved), changeReview }
}
