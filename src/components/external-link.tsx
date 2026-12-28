import type { ReactNode } from 'react'

/** Opens in the browser of the phone, so the app stays where it is. */
export function ExternalLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <a href={to} target="_blank" rel="noreferrer" className="underline underline-offset-2">
      {children}
    </a>
  )
}
