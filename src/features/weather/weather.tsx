import { ExternalLink } from '@/components/external-link.tsx'
import { Button } from '@/components/ui/button.tsx'
import type { Outlook } from '@/domain/forecast.ts'
import { copy } from '@/lib/copy.ts'
import { degrees } from '@/lib/degrees.ts'
import { formatMoment } from '@/lib/format-day.ts'

import { WeatherArt } from './weather-art.tsx'
import { clock, conditions, headline, temperatures } from './weather-text.ts'

/** The coldest hour is the large one, because that is what one dresses for. */
export function WeatherTitle({ outlook }: { outlook: Outlook }) {
  return (
    <>
      <span className="sr-only">{headline(outlook)}</span>
      <span aria-hidden="true" className="-ml-1 flex items-center gap-2">
        <WeatherArt {...outlook} />
        <span className="flex min-w-0 items-baseline gap-2.5">
          <span className="text-temperature">{degrees(outlook.coldest)}</span>
          <span className="text-section tracking-normal text-pretty first-letter:uppercase">
            {conditions(outlook)}
          </span>
        </span>
      </span>
    </>
  )
}

type WeatherDetailsProps = {
  /** Nothing while it is not known. */
  outlook: Outlook | undefined
  /** Only when nothing else on the screen says it. */
  day: string | undefined
  place: string
  /** How the last request went. */
  request: { receivedAt: number; isFetching: boolean; hasFailed: boolean; retry: () => void }
}

export function WeatherDetails({ outlook, day, place, request }: WeatherDetailsProps) {
  const { receivedAt, isFetching, hasFailed, retry } = request
  if (!outlook && isFetching) return <Note>{copy.weather.loading}</Note>

  return (
    <>
      {outlook ? (
        <div className="pl-15 text-sm text-muted-foreground">
          <p className="text-pretty">
            {copy.weather.details({
              day,
              from: clock(outlook.from),
              to: clock(outlook.to),
              temperatures: temperatures(outlook),
            })}
          </p>
          <p className="mt-0.5 text-xs wrap-anywhere">
            {place}
            {' · '}
            <ExternalLink to="https://open-meteo.com/">{copy.weather.source}</ExternalLink>
          </p>
        </div>
      ) : (
        <Note>{copy.weather.failed}</Note>
      )}
      {outlook && hasFailed && (
        <div className="mt-2.5">
          <Note>{copy.weather.outdated(formatMoment(receivedAt))}</Note>
        </div>
      )}
      {(!outlook || hasFailed) && (
        <Button
          variant="secondary"
          disabled={isFetching}
          onClick={retry}
          className="mt-3 self-start"
        >
          {copy.error.action}
        </Button>
      )}
    </>
  )
}

function Note({ children }: { children: string }) {
  return <p className="mt-0.5 text-pretty wrap-anywhere text-muted-foreground">{children}</p>
}
