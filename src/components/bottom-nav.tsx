import { Link, useLocation, useRouter } from '@tanstack/react-router'
import type { MouseEvent, ReactNode } from 'react'

import { copy } from '@/lib/copy.ts'
import { tabFor, type TabPath } from '@/lib/navigation-type.ts'

import { AddIcon, BowTieIcon, HistoryIcon, TodayIcon, WardrobeIcon } from './icons.tsx'

/** @param suitUp The middle button, a `SuitUpButton`. */
export function BottomNav({ suitUp }: { suitUp: ReactNode }) {
  return (
    <nav
      aria-label={copy.nav.label}
      className="pointer-events-auto absolute inset-x-0 bottom-0 mx-auto max-w-md"
    >
      <NavBackground />

      <div className="relative grid h-nav grid-cols-5">
        <Tab to="/" icon={<TodayIcon />} label={copy.nav.today} />
        <Tab to="/wardrobe" icon={<WardrobeIcon />} label={copy.nav.wardrobe} />
        {suitUp}
        <Tab to="/add" icon={<AddIcon />} label={copy.nav.add} />
        <Tab to="/history" icon={<HistoryIcon />} label={copy.nav.history} />
      </div>

      <div className="relative h-[env(safe-area-inset-bottom)] bg-card" />
    </nav>
  )
}

type TabProps = { to: TabPath; icon: ReactNode; label: string }

function Tab({ to, icon, label }: TabProps) {
  const router = useRouter()
  const selected = useLocation({ select: ({ pathname }) => tabFor(pathname) === to })

  /** On a phone, a tap on the tab you are on leads back to the top of it. */
  function scrollUpIfHere(event: MouseEvent) {
    if (router.latestLocation.pathname !== to) return

    // The router would put the page back where it was.
    event.preventDefault()
    const isCalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: 0, behavior: isCalm ? 'instant' : 'smooth' })
  }

  return (
    <Link
      to={to}
      activeOptions={{ exact: true }}
      aria-current={selected ? 'page' : undefined}
      onClick={scrollUpIfHere}
      className="flex press flex-col items-center justify-end gap-[6px] pb-[17px] text-nav font-medium text-muted-foreground aria-[current=page]:font-semibold aria-[current=page]:text-brand"
    >
      {icon}
      {label}
    </Link>
  )
}

type SuitUpButtonProps = {
  label: string
  /** While it looks for an outfit, and while the rails bring it. */
  busy: 'waiting' | 'rolling' | undefined
  onPress: () => void
}

export function SuitUpButton({ label, busy, onPress }: SuitUpButtonProps) {
  return (
    <button
      type="button"
      onClick={onPress}
      className="flex flex-col items-center justify-end gap-[10px] pb-[17px] text-nav font-bold"
    >
      <span data-bow-tie data-busy={busy} className="suit-up-key size-[62px]">
        <span className="suit-up-face text-brand-foreground">
          <BowTieIcon />
        </span>
      </span>
      {label}
    </button>
  )
}

/** The bar stretches on both sides while the notch keeps its shape. */
function NavBackground() {
  return (
    <div aria-hidden="true" className="absolute inset-0 flex drop-shadow-nav">
      <div className="mt-[24px] -mr-px flex-1 bg-card" />
      <svg width="160" height="112" viewBox="0 0 160 112" className="shrink-0 fill-card">
        {/* What scrolls by fades out in the notch, before it reaches the name under the key. */}
        <linearGradient id="notch" x2="0" y2="1">
          <stop offset="0.2" stopColor="var(--background)" stopOpacity="0" />
          <stop offset="0.85" stopColor="var(--background)" />
        </linearGradient>
        <path fill="url(#notch)" d="M0 24H160V84H0Z" />
        <path d="M0 24C26 24 31 38 40 54C49 70 63 79 80 79C97 79 111 70 120 54C129 38 134 24 160 24V112H0Z" />
      </svg>
      <div className="mt-[24px] -ml-px flex-1 bg-card" />
    </div>
  )
}
