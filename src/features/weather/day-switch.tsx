import { copy } from '@/lib/copy.ts'

type DaySwitchProps = { isTonight: boolean; onSwitch: () => void }

/** In the evening: dress to go out now, or for tomorrow. */
export function DaySwitch({ isTonight, onSwitch }: DaySwitchProps) {
  return (
    <fieldset aria-label={copy.weather.dressFor} className="flex rounded-full bg-card/50">
      {(['tonight', 'tomorrow'] as const).map((day) => {
        const isChosen = isTonight === (day === 'tonight')

        return (
          <button
            key={day}
            type="button"
            aria-pressed={isChosen}
            onClick={isChosen ? undefined : onSwitch}
            className="group flex h-12 press items-center p-1 text-muted-foreground aria-pressed:text-foreground"
          >
            <span className="flex h-full items-center rounded-full px-4 font-medium group-aria-pressed:bg-card group-aria-pressed:font-semibold group-aria-pressed:shadow-control">
              {copy.weather.days[day]}
            </span>
          </button>
        )
      })}
    </fieldset>
  )
}
