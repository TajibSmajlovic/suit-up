import type { QueryClient } from '@tanstack/react-query'
import { HeadContent, Link, Outlet, createRootRouteWithContext } from '@tanstack/react-router'

import { BottomNav } from '@/components/bottom-nav.tsx'
import { EmptyState } from '@/components/screen.tsx'
import { buttonVariants } from '@/components/ui/button.tsx'
import { Toaster } from '@/components/ui/toaster.tsx'
import { IS_MOCK } from '@/data/database.ts'
import { copy } from '@/lib/copy.ts'

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: AppShell,
  notFoundComponent: NotFound,
})

function AppShell() {
  return (
    <>
      <HeadContent />
      <div className="mx-auto max-w-md overflow-x-clip">
        <main className="screen px-6 pt-8.5 pb-[calc(var(--spacing-nav)+1.5rem)]">
          <Outlet />
        </main>
      </div>
      <div className="above-screens">
        {IS_MOCK && <MockLabel />}
        <BottomNav />
        <Toaster />
      </div>
    </>
  )
}

/** It sits in the empty space above every title, so the screen below looks as it does for real. */
function MockLabel() {
  return (
    <p className="absolute inset-x-0 top-2 mx-auto w-fit rounded-full bg-primary px-3 text-nav text-primary-foreground">
      {copy.mockLabel}
    </p>
  )
}

function NotFound() {
  return (
    <EmptyState
      title={copy.notFound.title}
      action={
        <Link to="/" className={buttonVariants()}>
          {copy.notFound.action}
        </Link>
      }
    />
  )
}
