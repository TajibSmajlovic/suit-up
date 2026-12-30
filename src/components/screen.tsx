import type { ReactNode } from 'react'

type ScreenProps = {
  title: ReactNode
  action?: ReactNode
  headerClassName?: string
  children: ReactNode
}

export function Screen({ title, action, headerClassName = '', children }: ScreenProps) {
  return (
    <>
      <header className={`flex items-start justify-between ${headerClassName}`}>
        <h1 className="min-w-0 text-title">{title}</h1>
        {action && <div className="-mt-1.5 -mr-3 shrink-0">{action}</div>}
      </header>
      {children}
    </>
  )
}

type EmptyStateProps = { art?: ReactNode; title: string; text?: string; action?: ReactNode }

/** Says what belongs on an empty screen and offers one way forward. */
export function EmptyState({ art, title, text, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center pt-16 text-center">
      {art}
      <h2 className="text-heading">{title}</h2>
      {text && <p className="mt-1.5 text-pretty text-muted-foreground">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

/**
 * Keeps the actions of a screen above the navigation, where the thumb is, also when the content is short. Long content
 * fades out under them. Anything that follows them on the screen has to be `relative`, or they cover it.
 */
export function BottomActions({
  children,
  stacked = false,
}: {
  children: ReactNode
  stacked?: boolean
}) {
  return (
    <div
      data-bottom-actions={stacked ? 'stacked' : 'single'}
      className="pointer-events-none sticky bottom-[calc(var(--spacing-nav)+env(safe-area-inset-bottom))] -mx-6 mt-auto flex flex-wrap gap-2 bg-linear-to-t from-background from-75% px-6 pt-6 pb-2 *:pointer-events-auto after:absolute after:inset-x-0 after:top-full after:h-[calc(var(--spacing-nav)+env(safe-area-inset-bottom))] after:bg-background"
    >
      {children}
    </div>
  )
}
