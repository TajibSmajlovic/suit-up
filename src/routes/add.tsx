import { createFileRoute } from '@tanstack/react-router'

import { Screen } from '@/components/screen.tsx'
import { copy, pageTitle } from '@/lib/copy.ts'

export const Route = createFileRoute('/add')({
  head: () => ({ meta: [{ title: pageTitle(copy.add.title) }] }),
  component: AddScreen,
})

function AddScreen() {
  return (
    <Screen title={copy.add.title}>
      <p className="mt-0.5 text-muted-foreground">{copy.add.notReady}</p>
    </Screen>
  )
}
