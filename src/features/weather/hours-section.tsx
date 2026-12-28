import { useMutation, useSuspenseQuery } from '@tanstack/react-query'

import { ExternalLink } from '@/components/external-link.tsx'
import { hoursOutsideQuery, saveHoursOutsideMutation } from '@/data/hours-outside.ts'
import { copy } from '@/lib/copy.ts'

import { clock } from './weather-text.ts'

const STARTS = Array.from({ length: 24 }, (_, hour) => hour)

export function HoursSection() {
  const { data: hours } = useSuspenseQuery(hoursOutsideQuery)
  const { mutate } = useMutation(saveHoursOutsideMutation)

  return (
    <section aria-labelledby="hours">
      <h2 id="hours" className="mt-6 text-section">
        {copy.hoursOutside.title}
      </h2>
      <p className="mt-1 text-pretty text-muted-foreground">{copy.hoursOutside.text}</p>
      <div className="mt-2">
        <HourField
          label={copy.hoursOutside.from}
          value={hours.from}
          hours={STARTS}
          onChange={(from) => mutate({ from, to: Math.max(hours.to, from + 1) })}
        />
        <HourField
          label={copy.hoursOutside.to}
          value={hours.to}
          hours={STARTS.map((hour) => hour + 1).filter((hour) => hour > hours.from)}
          onChange={(to) => mutate({ ...hours, to })}
        />
      </div>
      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-muted-foreground">
        <ExternalLink to="https://open-meteo.com/">{copy.weather.source}</ExternalLink>
        <ExternalLink to="https://open-meteo.com/en/licence">{copy.weather.licence}</ExternalLink>
        <ExternalLink to="https://www.geonames.org/">{copy.weather.townsSource}</ExternalLink>
      </p>
    </section>
  )
}

type HourFieldProps = {
  label: string
  value: number
  hours: readonly number[]
  onChange: (hour: number) => void
}

/** The phone shows its own list of hours, which is easier to scroll than any of ours. */
function HourField({ label, value, hours, onChange }: HourFieldProps) {
  return (
    <label className="flex min-h-12.5 items-center justify-between gap-6 text-muted-foreground">
      {label}
      <select
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="h-12 flex-1 appearance-none rounded-lg text-right font-semibold text-foreground [text-align-last:right]"
      >
        {hours.map((hour) => (
          <option key={hour} value={hour}>
            {clock(hour)}
          </option>
        ))}
      </select>
    </label>
  )
}
