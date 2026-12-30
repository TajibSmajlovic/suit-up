import type { QueryClient } from '@tanstack/react-query'
import { HeadContent, Link, Outlet, createRootRouteWithContext } from '@tanstack/react-router'
import type { ReactNode } from 'react'

import { BottomNav } from '@/components/bottom-nav.tsx'
import { EmptyState } from '@/components/screen.tsx'
import { buttonVariants } from '@/components/ui/button.tsx'
import { Toaster } from '@/components/ui/toaster.tsx'
import { IS_MOCK } from '@/data/database.ts'
import { copy } from '@/lib/copy.ts'
import { saveFile } from '@/lib/save-file.ts'

import { ScreenError } from './-components/screen-error.tsx'
import { SuitUp } from './-components/suit-up.tsx'
import { DayContext, loadDay, useCurrentDay } from './-hooks/use-day.ts'

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  loader: loadDay,
  component: AppShell,
  errorComponent: AppError,
  notFoundComponent: NotFound,
})

function AppShell() {
  const day = useCurrentDay()

  return (
    <DayContext value={day}>
      <Frame navigation={<BottomNav suitUp={<SuitUp />} />}>
        <Outlet />
      </Frame>
    </DayContext>
  )
}

/** Without the navigation, because Suit up needs the clothes that did not load. */
function AppError() {
  return (
    <Frame>
      <ScreenError />
    </Frame>
  )
}

function Frame({ navigation, children }: { navigation?: ReactNode; children: ReactNode }) {
  return (
    <>
      <HeadContent />
      {/* The opening moves the screen up from below. Unclipped, that room would stay, and the page would scroll. */}
      <div className="mx-auto max-w-md overflow-clip">
        <main className="screen flex flex-col px-6 pt-8.5 pb-[calc(var(--spacing-nav)+env(safe-area-inset-bottom)+1.5rem)]">
          {children}
        </main>
      </div>
      <div className="above-screens">
        {IS_MOCK && <MockLabel />}
        {navigation}
        <Toaster />
      </div>
    </>
  )
}

/**
 * It sits in the empty margin beside every screen, so the screen looks as it does for real. A tap saves
 * a package made from the mock clothes, to import it as a real one.
 */
function MockLabel() {
  return (
    <button
      type="button"
      title={copy.mock.savePackage}
      onClick={saveMockPackage}
      className="pointer-events-auto fixed top-1/2 left-0 grid w-5 place-items-center rounded-r-lg bg-primary px-3 text-nav leading-none text-primary-foreground [writing-mode:vertical-rl]"
    >
      {copy.mock.label}
    </button>
  )
}

async function saveMockPackage() {
  const { createMockPackage } = await import('@/data/mock/mock-package.ts')
  saveFile(await createMockPackage(), 'mock-package.zip')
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
