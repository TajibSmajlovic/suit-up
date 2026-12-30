import { Link, useRouter } from '@tanstack/react-router'

import { copy } from '@/lib/copy.ts'
import { leaveTo, type ScreenAddress } from '@/lib/leave-to.ts'

import { ArrowLeftIcon, BackIcon } from './icons.tsx'
import { buttonVariants } from './ui/button.tsx'

export function BackLink({ children, ...screen }: ScreenAddress & { children?: string }) {
  const router = useRouter()
  const iconOnly = children === undefined

  const link = (
    <Link
      {...screen}
      onClick={(event) => {
        event.preventDefault()
        leaveTo(router, screen)
      }}
      aria-label={iconOnly ? copy.back : undefined}
      className={
        iconOnly
          ? buttonVariants({ variant: 'ghost', size: 'icon', className: 'back-arrow' })
          : '-mt-1.5 -ml-2.5 flex h-12 w-fit press items-center gap-1 pr-3 text-section'
      }
    >
      {iconOnly ? <ArrowLeftIcon /> : <BackIcon />}
      {children}
    </Link>
  )

  return iconOnly ? link : <header className="back-header">{link}</header>
}
