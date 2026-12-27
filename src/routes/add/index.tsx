import { Link, createFileRoute } from '@tanstack/react-router'

import { Screen } from '@/components/screen.tsx'
import { buttonVariants } from '@/components/ui/button.tsx'
import { copy, pageTitle } from '@/lib/copy.ts'

export const Route = createFileRoute('/add/')({
  head: () => ({ meta: [{ title: pageTitle(copy.add.title) }] }),
  component: AddScreen,
})

function AddScreen() {
  return (
    <Screen title={copy.add.title}>
      <p className="mt-0.5 text-pretty text-muted-foreground">{copy.add.text}</p>
      <Link to="/add/item" className={buttonVariants({ className: 'mt-5' })}>
        {copy.add.enter}
      </Link>
    </Screen>
  )
}
