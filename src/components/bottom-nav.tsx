import { Link, useRouter } from '@tanstack/react-router'
import type { MouseEvent, ReactNode } from 'react'

import { copy } from '@/lib/copy.ts'
import type { TabPath } from '@/lib/navigation-type.ts'

import { AddIcon, BowTieIcon, HistoryIcon, TodayIcon, WardrobeIcon } from './icons.tsx'

export function BottomNav() {
  return (
    <nav
      aria-label={copy.nav.label}
      className="pointer-events-auto absolute inset-x-0 bottom-0 mx-auto max-w-md"
    >
      <NavBackground />

      <div className="relative grid h-nav grid-cols-5">
        <Tab to="/" icon={<TodayIcon />} label={copy.nav.today} />
        <Tab to="/wardrobe" icon={<WardrobeIcon />} label={copy.nav.wardrobe} />
        <SuitUpButton />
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
      activeOptions={{ exact: to === '/', includeSearch: false }}
      onClick={scrollUpIfHere}
      className="flex press flex-col items-center justify-end gap-[6px] pb-[17px] text-nav font-medium text-muted-foreground aria-[current=page]:font-semibold aria-[current=page]:text-brand"
    >
      {icon}
      {label}
    </Link>
  )
}

/** Disabled until the Suit up feature exists: docs/plans/active/v1.md. */
function SuitUpButton() {
  return (
    <button
      type="button"
      disabled
      className="group flex flex-col items-center justify-end gap-[10px] pb-[17px] text-nav font-bold"
    >
      <span
        data-bow-tie
        className="grid size-[66px] place-items-center rounded-full bg-brand text-brand-foreground group-disabled:bg-disabled group-disabled:text-disabled-foreground"
      >
        <BowTieIcon />
      </span>
      {copy.nav.suitUp}
    </button>
  )
}

/** The bar stretches on both sides while the notch keeps its shape. */
function NavBackground() {
  return (
    <div aria-hidden="true" className="absolute inset-0 flex drop-shadow-nav">
      <div className="mt-[24px] -mr-px flex-1 bg-card" />
      <svg width="160" height="112" viewBox="0 0 160 112" className="shrink-0 fill-card">
        <path d="M0 24C26 24 31 38 40 54C49 70 63 79 80 79C97 79 111 70 120 54C129 38 134 24 160 24V112H0Z" />
      </svg>
      <div className="mt-[24px] -ml-px flex-1 bg-card" />
    </div>
  )
}
