import type { ReactNode } from 'react'

import { ExternalLink } from '@/components/external-link.tsx'
import { OpenBelowIcon } from '@/components/icons.tsx'
import { Button } from '@/components/ui/button.tsx'
import { Popover } from '@/components/ui/popover.tsx'
import type { Outlook } from '@/domain/forecast.ts'
import { copy } from '@/lib/copy.ts'
import { degrees } from '@/lib/degrees.ts'
import { formatMoment } from '@/lib/format-day.ts'

import { WeatherArt } from './weather-art.tsx'
import { clock, conditions, temperatures } from './weather-text.ts'

type WeatherCornerProps = {
  /** Nothing while it is not known. */
  outlook: Outlook | undefined
  /** Below the weather, such as the open wardrobe. */
  caption: string
  /** What the hours belong to, such as `Tonight`. */
  day: string
  place: string
  /** How the last request went. */
  request: { receivedAt: number; isFetching: boolean; hasFailed: boolean; retry: () => void }
  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
  /** What else belongs to the place and the time, for the card. */
  children: ReactNode
}

export const WEATHER_CORNER =
  'opens-last absolute top-0 -left-2 z-2 flex w-28 flex-col items-start gap-0.5 text-left text-sm leading-tight out-of-the-way'

/** The weather in the free corner beside the figure. A tap opens a card with everything about where and when. */
export function WeatherCorner(props: WeatherCornerProps) {
  const { outlook, caption, day, place, request, isOpen, onOpenChange, children } = props
  const { receivedAt, isFetching, hasFailed, retry } = request
  const isWaiting = !outlook && isFetching

  return (
    <Popover
      title={place}
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      triggerClassName={WEATHER_CORNER}
      trigger={
        <>
          {outlook && (
            // The coldest hour is the large one, because that is what one dresses for.
            <>
              <WeatherArt {...outlook} />
              <span className="text-temperature">{degrees(outlook.coldest)}</span>
            </>
          )}
          <span className="font-semibold first-letter:uppercase">
            {outlook && conditions(outlook)}
            {!outlook && (isWaiting ? copy.weather.loading : copy.weather.unknown)}
          </span>
          <span className="text-muted-foreground [&_svg]:inline">
            {outlook && hasFailed ? copy.weather.old : caption}
            <OpenBelowIcon />
          </span>
        </>
      }
    >
      {outlook && (
        <Note>
          {copy.weather.details({
            day,
            from: clock(outlook.from),
            to: clock(outlook.to),
            temperatures: temperatures(outlook),
          })}
        </Note>
      )}
      {isWaiting && <Note>{copy.weather.loading}</Note>}
      {hasFailed && (
        <>
          <Note>
            {outlook ? copy.weather.outdated(formatMoment(receivedAt)) : copy.weather.failed}
          </Note>
          <Button
            variant="secondary"
            disabled={isFetching}
            onClick={retry}
            className="mt-3 bg-background"
          >
            {copy.error.action}
          </Button>
        </>
      )}
      {children}
      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 py-2 text-sm">
        <ExternalLink to="https://open-meteo.com/">{copy.weather.source}</ExternalLink>
        <ExternalLink to="https://open-meteo.com/en/licence">{copy.weather.licence}</ExternalLink>
        <ExternalLink to="https://www.geonames.org/">{copy.weather.townsSource}</ExternalLink>
      </p>
    </Popover>
  )
}

/** Stands in the corner until the wardrobe has a place. Without color, because it is no forecast. */
export function WeatherToCome() {
  return (
    <>
      <span className="opacity-60 grayscale">
        <WeatherArt sky="partly-cloudy" />
      </span>
      <span className="text-base font-semibold">{copy.weather.title}</span>
      <span className="whitespace-nowrap text-muted-foreground [&_svg]:inline">
        {copy.weather.choosePlace}
        <OpenBelowIcon />
      </span>
    </>
  )
}

function Note({ children }: { children: string }) {
  return <p className="mt-1 text-pretty wrap-anywhere text-muted-foreground">{children}</p>
}
