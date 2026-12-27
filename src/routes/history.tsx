import { Link, createFileRoute } from '@tanstack/react-router'

import { EmptyState, Screen } from '@/components/screen.tsx'
import { buttonVariants } from '@/components/ui/button.tsx'
import { copy, pageTitle } from '@/lib/copy.ts'

export const Route = createFileRoute('/history')({
  head: () => ({ meta: [{ title: pageTitle(copy.history.title) }] }),
  component: HistoryScreen,
})

function HistoryScreen() {
  return (
    <Screen title={copy.history.title}>
      <EmptyState
        title={copy.history.empty.title}
        text={copy.history.empty.text}
        action={
          <Link to="/" className={buttonVariants()}>
            {copy.history.empty.action}
          </Link>
        }
      />
    </Screen>
  )
}
