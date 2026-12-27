import type { QueryClient } from '@tanstack/react-query'
import { HeadContent, Link, Outlet, createRootRouteWithContext } from '@tanstack/react-router'

import { BottomNav } from '@/components/bottom-nav.tsx'
import { EmptyState } from '@/components/screen.tsx'
import { buttonVariants } from '@/components/ui/button.tsx'
import { copy } from '@/lib/copy.ts'

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: AppShell,
  notFoundComponent: NotFound,
})

function AppShell() {
  return (
    <>
      <HeadContent />
      <div className="mx-auto max-w-md pb-nav">
        <Outlet />
      </div>
      <BottomNav />
    </>
  )
}

function NotFound() {
  return (
    <main className="px-6">
      <EmptyState
        title={copy.notFound.title}
        action={
          <Link to="/" className={buttonVariants()}>
            {copy.notFound.action}
          </Link>
        }
      />
    </main>
  )
}
