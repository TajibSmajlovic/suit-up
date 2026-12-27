import { Link, createFileRoute } from '@tanstack/react-router'

import { BackIcon } from '@/components/icons.tsx'
import { copy, pageTitle } from '@/lib/copy.ts'

export const Route = createFileRoute('/settings')({
  head: () => ({ meta: [{ title: pageTitle(copy.settings.title) }] }),
  component: SettingsScreen,
})

function SettingsScreen() {
  return (
    <>
      <Link
        to="/"
        className="-mt-1.5 -ml-2.5 flex h-12 w-fit press items-center gap-1 pr-3 text-section"
      >
        <BackIcon />
        {copy.settings.back}
      </Link>
      <h1 className="text-title">{copy.settings.title}</h1>
      <h2 className="mt-6 text-section">{copy.settings.dataTitle}</h2>
      <p className="mt-1 text-muted-foreground">{copy.settings.dataText}</p>
    </>
  )
}
