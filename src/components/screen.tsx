import type { ReactNode } from 'react'

type ScreenProps = { title: string; action?: ReactNode; children: ReactNode }

/** The frame every tab shares: a title, one optional action beside it, and the content. */
export function Screen({ title, action, children }: ScreenProps) {
  return (
    <main className="px-6 pt-8.5 pb-6">
      <header className="flex items-start justify-between">
        <h1 className="text-title">{title}</h1>
        {action}
      </header>
      {children}
    </main>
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
