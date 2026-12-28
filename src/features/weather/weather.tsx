import { ExternalLink } from '@/components/external-link.tsx'
import { Button } from '@/components/ui/button.tsx'
import type { Place } from '@/domain/place.ts'
import { copy } from '@/lib/copy.ts'
import { formatMoment } from '@/lib/format-day.ts'

import { useOutlook } from './use-outlook.ts'
import { clock, headline, temperatures } from './weather-text.ts'

/** The title of Today, once the weather is known. */
export function WeatherTitle({ place }: { place: Place }) {
  const { outlook } = useOutlook(place)

  return outlook ? headline(outlook) : copy.today.title
}

type WeatherDetailsProps = {
  place: Place
  /** Stands for a place that has no name of its own. */
  wardrobeName: string
}

export function WeatherDetails({ place, wardrobeName }: WeatherDetailsProps) {
  const { outlook, receivedAt, isFetching, hasFailed, refetch } = useOutlook(place)

  if (!outlook && isFetching) return <Note>{copy.weather.loading}</Note>

  return (
    <>
      <Note>
        {outlook
          ? copy.weather.details({
              isTomorrow: outlook.isTomorrow,
              from: clock(outlook.from),
              to: clock(outlook.to),
              place: place.name ?? wardrobeName,
              temperatures: temperatures(outlook),
            })
          : copy.weather.failed}
      </Note>
      {outlook && hasFailed && <Note>{copy.weather.outdated(formatMoment(receivedAt))}</Note>}
      {outlook && (
        <p className="mt-1 text-sm text-muted-foreground">
          <ExternalLink to="https://open-meteo.com/">{copy.weather.source}</ExternalLink>
        </p>
      )}
      {(!outlook || hasFailed) && (
        <Button
          variant="secondary"
          disabled={isFetching}
          onClick={() => void refetch()}
          className="mt-3"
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
