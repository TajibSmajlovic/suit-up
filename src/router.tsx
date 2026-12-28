import { MutationCache, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  createBrowserHistory,
  createRouter,
  useRouter,
  type AnyRouter,
  type RouterHistory,
} from '@tanstack/react-router'

import { EmptyState } from '@/components/screen.tsx'
import { Button } from '@/components/ui/button.tsx'
import { showToast } from '@/components/ui/toaster.tsx'
import { LostPictureError } from '@/data/items.ts'
import { copy } from '@/lib/copy.ts'
import { replaceScreen } from '@/lib/replace-screen.ts'

import { routeTree } from './routeTree.gen.ts'

/** Android can move the old screen away itself during a Back gesture. Animating it again would flash. */
let phoneHasAnimated = false

// The router changes the screen in a listener of its own, so this one has to be added first.
window.addEventListener('popstate', (event) => {
  phoneHasAnimated = event.hasUAVisualTransition
})

/** The whole app. Tests pass their own history, the browser uses the address bar. */
export function createAppRouter(history: RouterHistory = createBrowserHistory()) {
  // Queries read this phone's database, which works offline and changes only through this app. The
  // forecast is the exception, and says at once that there is no connection.
  const queryClient = new QueryClient({
    // Every write is a mutation, so none of them can fail in silence.
    mutationCache: new MutationCache({ onError: (error) => showToast(reasonFor(error)) }),
    defaultOptions: {
      queries: { networkMode: 'always', staleTime: Infinity, retry: false },
      mutations: { networkMode: 'always' },
    },
  })

  const router = createRouter({
    routeTree,
    history,
    context: { queryClient },
    Wrap: ({ children }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    ),
    defaultPreload: 'intent',
    // Query decides what is fresh, so the router keeps no copy of its own.
    defaultPreloadStaleTime: 0,
    defaultErrorComponent: ScreenError,
    scrollRestoration: true,
  })
  animateNavigation(router)

  return router
}

function reasonFor(error: Error): string {
  if (error instanceof LostPictureError) return copy.backup.lostPicture(error.itemName)

  return error.name === 'QuotaExceededError' ? copy.error.noSpace : copy.error.notSaved
}

/**
 * The router's own view transitions turn both screens into pictures, which take no taps until the
 * animation ends.
 */
function animateNavigation(router: AnyRouter) {
  router.startViewTransition = (replace) => {
    const from = router.stores.resolvedLocation.get()?.pathname
    const to = router.latestLocation.pathname
    const isAnimated = from !== undefined && from !== to && !phoneHasAnimated
    phoneHasAnimated = false

    return isAnimated ? replaceScreen({ from, to }, replace) : replace()
  }
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof createAppRouter>
  }
}

function ScreenError() {
  const { invalidate } = useRouter()

  return (
    <EmptyState
      title={copy.error.title}
      text={copy.error.text}
      action={<Button onClick={() => void invalidate()}>{copy.error.action}</Button>}
    />
  )
}
