import { useMutation, useSuspenseQuery } from '@tanstack/react-query'

import { OpenBelowIcon } from '@/components/icons.tsx'
import { hoursOutsideQuery, saveHoursOutsideMutation } from '@/data/hours-outside.ts'
import { copy } from '@/lib/copy.ts'

import { clock } from './weather-text.ts'

const STARTS = Array.from({ length: 24 }, (_, hour) => hour)

export function HoursSection() {
  const { data: hours } = useSuspenseQuery(hoursOutsideQuery)
  const { mutate } = useMutation(saveHoursOutsideMutation)

  return (
    <section aria-labelledby="hours" className="-mx-2 mt-5 rounded-[28px] bg-card p-5">
      <h2 id="hours" className="text-section">
        {copy.hoursOutside.title}
      </h2>
      <p className="mt-1 text-pretty text-muted-foreground">{copy.hoursOutside.text}</p>
      <div className="mt-4 grid grid-cols-2 gap-2">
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
    </section>
  )
}

type HourFieldProps = {
  label: string
  value: number
  hours: readonly number[]
  onChange: (hour: number) => void
}

/**
 * The phone shows its own list of hours, which is easier to scroll than any of ours. The list lies over the label and the
 * arrow, so a tap anywhere on the field opens it.
 */
function HourField({ label, value, hours, onChange }: HourFieldProps) {
  return (
    <label className="grid min-h-16 rounded-2xl bg-background *:[grid-area:1/1]">
      <span className="px-4 pt-2 text-sm text-muted-foreground">{label}</span>
      <span className="self-center justify-self-end pr-3">
        <OpenBelowIcon />
      </span>
      <select
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="appearance-none rounded-2xl px-4 pt-7 pb-2 font-semibold"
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
