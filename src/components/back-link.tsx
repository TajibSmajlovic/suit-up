import { Link, useRouter } from '@tanstack/react-router'
import type { ReactNode } from 'react'

import { leaveTo, type ScreenAddress } from '@/lib/leave-to.ts'

import { BackIcon } from './icons.tsx'

/** Leads up to the screen that this one lies on. */
export function BackLink({ children, ...screen }: ScreenAddress & { children: ReactNode }) {
  const router = useRouter()

  return (
    <Link
      {...screen}
      onClick={(event) => {
        event.preventDefault()
        leaveTo(router, screen)
      }}
      className="-mt-1.5 -ml-2.5 flex h-12 w-fit press items-center gap-1 pr-3 text-section"
    >
      <BackIcon />
      {children}
    </Link>
  )
}
