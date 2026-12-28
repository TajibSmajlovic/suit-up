import { useQueryClient, useSuspenseQuery, type QueryClient } from '@tanstack/react-query'
import { redirect } from '@tanstack/react-router'

import { reviewQuery, type OpenReview } from '@/data/package.ts'

import { loadWardrobe } from '../-use-wardrobe.ts'

type LoaderContext = { context: { queryClient: QueryClient } }

/** The loader of every screen that shows a review. Without one, the way there starts at Add. */
export async function loadReview({ context }: LoaderContext): Promise<OpenReview> {
  await loadWardrobe({ context })

  const review = context.queryClient.getQueryData(reviewQuery.queryKey)
  if (!review) throw redirect({ to: '/add', replace: true })

  return review
}

export function useReview() {
  const client = useQueryClient()
  const { data: review } = useSuspenseQuery(reviewQuery)

  /** Works on the review as it is at that moment, because Undo calls it later. */
  function changeReview(change: (review: OpenReview) => OpenReview | null) {
    client.setQueryData(reviewQuery.queryKey, (current) => current && change(current))
  }

  return { review, changeReview }
}
