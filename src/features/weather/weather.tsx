import { ExternalLink } from '@/components/external-link.tsx'
import { InfoIcon } from '@/components/icons.tsx'
import { Button } from '@/components/ui/button.tsx'
import { Popover } from '@/components/ui/popover.tsx'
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
        <Popover
          title={place}
          trigger={
            <>
              {copy.weather.details({
                day,
                from: clock(outlook.from),
                to: clock(outlook.to),
                temperatures: temperatures(outlook),
              })}
              <InfoIcon />
            </>
          }
          // The large weather above belongs to the button too, but not the settings beside it.
          triggerClassName="relative flex items-center gap-1.5 pl-15 text-left text-sm text-pretty text-muted-foreground after:absolute after:-top-12 after:right-12 after:-bottom-2 after:left-0"
        >
          <p className="flex flex-wrap gap-x-4 gap-y-1.5 py-2 text-sm">
            <ExternalLink to="https://open-meteo.com/">{copy.weather.source}</ExternalLink>
            <ExternalLink to="https://open-meteo.com/en/licence">
              {copy.weather.licence}
            </ExternalLink>
            <ExternalLink to="https://www.geonames.org/">{copy.weather.townsSource}</ExternalLink>
          </p>
        </Popover>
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
