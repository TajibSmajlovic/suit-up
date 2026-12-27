import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  createBrowserHistory,
  createRouter,
  useRouter,
  type RouterHistory,
} from '@tanstack/react-router'

import { EmptyState } from '@/components/screen.tsx'
import { Button } from '@/components/ui/button.tsx'
import { copy } from '@/lib/copy.ts'

import { routeTree } from './routeTree.gen.ts'

/** The whole app. Tests pass their own history, the browser uses the address bar. */
export function createAppRouter(history: RouterHistory = createBrowserHistory()) {
  // Queries read this phone's database, which works offline and changes only through this app.
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { networkMode: 'always', staleTime: Infinity, retry: false },
      mutations: { networkMode: 'always' },
    },
  })

  return createRouter({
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
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof createAppRouter>
  }
}

function ScreenError() {
  const { invalidate } = useRouter()

  return (
    <main className="px-6">
      <EmptyState
        title={copy.error.title}
        text={copy.error.text}
        action={<Button onClick={() => void invalidate()}>{copy.error.action}</Button>}
      />
    </main>
  )
}
