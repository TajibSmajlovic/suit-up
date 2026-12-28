import { ExternalLink } from '@/components/external-link.tsx'
import { Button } from '@/components/ui/button.tsx'
import type { Outlook } from '@/domain/forecast.ts'
import { copy } from '@/lib/copy.ts'
import { formatMoment } from '@/lib/format-day.ts'

import { clock, temperatures } from './weather-text.ts'

type WeatherDetailsProps = {
  /** Nothing while it is not known. */
  outlook: Outlook | undefined
  isTonight: boolean
  place: string
  /** How the last request went. */
  request: { receivedAt: number; isFetching: boolean; hasFailed: boolean; retry: () => void }
}

export function WeatherDetails({ outlook, isTonight, place, request }: WeatherDetailsProps) {
  const { receivedAt, isFetching, hasFailed, retry } = request
  if (!outlook && isFetching) return <Note>{copy.weather.loading}</Note>

  return (
    <>
      <Note>{outlook ? describe(outlook, isTonight, place) : copy.weather.failed}</Note>
      {outlook && hasFailed && <Note>{copy.weather.outdated(formatMoment(receivedAt))}</Note>}
      {outlook && (
        <p className="mt-1 text-sm text-muted-foreground">
          <ExternalLink to="https://open-meteo.com/">{copy.weather.source}</ExternalLink>
        </p>
      )}
      {(!outlook || hasFailed) && (
        <Button variant="secondary" disabled={isFetching} onClick={retry} className="mt-3">
          {copy.error.action}
        </Button>
      )}
    </>
  )
}

function describe(outlook: Outlook, isTonight: boolean, place: string): string {
  const { tonight, tomorrow, today } = copy.weather.days
  const day = outlook.isTomorrow ? tomorrow : today

  return copy.weather.details({
    day: isTonight ? tonight : day,
    from: clock(outlook.from),
    to: clock(outlook.to),
    place,
    temperatures: temperatures(outlook),
  })
}

function Note({ children }: { children: string }) {
  return <p className="mt-0.5 text-pretty wrap-anywhere text-muted-foreground">{children}</p>
}
