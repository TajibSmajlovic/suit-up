import { useMutation } from '@tanstack/react-query'
import { Link, createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'

import { SlidersIcon } from '@/components/icons.tsx'
import { Screen } from '@/components/screen.tsx'
import { Button, buttonVariants } from '@/components/ui/button.tsx'
import { hoursOutsideQuery } from '@/data/hours-outside.ts'
import { saveWardrobeMutation } from '@/data/wardrobes.ts'
import type { Wardrobe } from '@/domain/wardrobe.ts'
import { PlaceSheet } from '@/features/wardrobe/place-sheet.tsx'
import { WeatherDetails, WeatherTitle } from '@/features/weather/weather.tsx'
import { copy, pageTitle } from '@/lib/copy.ts'

import { loadWardrobe, useWardrobe } from './-use-wardrobe.ts'

export const Route = createFileRoute('/')({
  loader: ({ context }) =>
    Promise.all([
      loadWardrobe({ context }),
      context.queryClient.ensureQueryData(hoursOutsideQuery),
    ]),
  head: () => ({ meta: [{ title: pageTitle(copy.today.title) }] }),
  component: TodayScreen,
})

function TodayScreen() {
  const { chosen, items } = useWardrobe()
  const { place, name } = chosen
  const isEmpty = items.length === 0

  return (
    <Screen
      title={place ? <WeatherTitle place={place} /> : copy.today.title}
      action={<SettingsLink />}
    >
      {place ? (
        <WeatherDetails place={place} wardrobeName={name} />
      ) : (
        <ChoosePlace wardrobe={chosen} />
      )}
      <p className="mt-6 text-muted-foreground">
        {isEmpty ? copy.today.emptyWardrobe : copy.today.notReady}
      </p>
      {isEmpty && (
        <Link to="/add" className={buttonVariants({ className: 'mt-4' })}>
          {copy.wardrobe.empty.action}
        </Link>
      )}
    </Screen>
  )
}

function ChoosePlace({ wardrobe }: { wardrobe: Wardrobe }) {
  const [isChoosing, setIsChoosing] = useState(false)
  const { mutate, isPending } = useMutation(saveWardrobeMutation)

  return (
    <>
      <p className="mt-0.5 text-pretty wrap-anywhere text-muted-foreground">
        {copy.today.noPlace(wardrobe.name)}
      </p>
      <Button
        variant="secondary"
        disabled={isPending}
        onClick={() => setIsChoosing(true)}
        className="mt-3"
      >
        {copy.today.choosePlace}
      </Button>
      <PlaceSheet
        isOpen={isChoosing}
        onOpenChange={setIsChoosing}
        onChoose={(place) => mutate({ wardrobe: { ...wardrobe, place } })}
      />
    </>
  )
}

function SettingsLink() {
  return (
    <Link
      to="/settings"
      aria-label={copy.today.openSettings}
      className={buttonVariants({ variant: 'ghost', size: 'icon', className: '-mt-1.5 -mr-3' })}
    >
      <SlidersIcon />
    </Link>
  )
}
