import { Toast } from '@base-ui/react/toast'

const toastManager = Toast.createToastManager()

type ToastAction = { label: string; onPress: () => void }

/** Long enough to read the message and reach the button with a thumb. */
const VISIBLE_FOR = 7000

/** Says what just happened, with at most one way to answer. A new message replaces the old one. */
export function showToast(title: string, action?: ToastAction): void {
  const id = toastManager.add({
    title,
    timeout: VISIBLE_FOR,
    ...(action && {
      actionProps: {
        children: action.label,
        onClick: () => {
          toastManager.close(id)
          action.onPress()
        },
      },
    }),
  })
}

/** Above the navigation, and above the actions that some screens have there. */
export function Toaster() {
  return (
    <Toast.Provider toastManager={toastManager} limit={1}>
      <Toast.Viewport className="absolute inset-x-4 bottom-[calc(var(--spacing-nav)+env(safe-area-inset-bottom)+0.5rem)] mx-auto max-w-[416px] in-[body:has([data-bottom-actions])]:bottom-[calc(var(--spacing-nav)+env(safe-area-inset-bottom)+4.5rem)]">
        <Toasts />
      </Toast.Viewport>
    </Toast.Provider>
  )
}

function Toasts() {
  const { toasts } = Toast.useToastManager()

  return toasts.map((toast) => (
    <Toast.Root
      key={toast.id}
      toast={toast}
      swipeDirection={['down', 'left', 'right']}
      className="pointer-events-auto absolute inset-x-0 bottom-0 toast rounded-[28px] bg-primary text-primary-foreground data-limited:hidden"
    >
      <Toast.Content className="flex min-h-14 items-center gap-2 py-1 pr-2 pl-5">
        <Toast.Title className="flex-1 py-2 text-pretty wrap-anywhere" />
        <Toast.Action className="h-12 press rounded-full px-4 font-semibold" />
      </Toast.Content>
    </Toast.Root>
  ))
}
