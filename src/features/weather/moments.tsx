import { OpenBelowIcon } from '@/components/icons.tsx'
import type { Planned } from '@/domain/day.ts'
import { PARTS, type MomentAhead } from '@/domain/moment.ts'
import { copy } from '@/lib/copy.ts'
import { degrees } from '@/lib/degrees.ts'

import { WeatherArt } from './weather-art.tsx'

const DAYS = ['today', 'tomorrow'] as const

const dayOf = ({ isTomorrow }: MomentAhead) => (isTomorrow ? 'tomorrow' : 'today')

/** `Tomorrow night` */
export const nameOf = (moment: MomentAhead): string => copy.moments[dayOf(moment)][moment.part]

type MomentButtonProps = { moment: MomentAhead; onPress: () => void }

/** What the outfit is for. It stands above the head of the figure, where nothing else is. */
export function MomentButton({ moment, onPress }: MomentButtonProps) {
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      onClick={onPress}
      className="opens-last absolute -top-1.5 left-1/2 z-2 flex h-12 -translate-x-1/2 press items-center whitespace-nowrap"
    >
      <span className="flex h-10 items-center gap-0.5 rounded-full bg-card pr-2.5 pl-4 text-sm font-semibold shadow-control [&_svg]:size-5">
        {nameOf(moment)}
        <OpenBelowIcon />
      </span>
    </button>
  )
}

type MomentTilesProps = {
  ahead: readonly Planned[]
  chosen: MomentAhead
  isWorn: (planned: Planned) => boolean
  onChoose: (planned: Planned) => void
}

/** The days stand beside each other and the parts of a day below each other, so each one has its own place. */
export function MomentTiles({ ahead, chosen, isWorn, onChoose }: MomentTilesProps) {
  // Without hours after those outside, no day has a night. Today can also be without a part that is over.
  const parts = PARTS.filter((part) => ahead.some(({ moment }) => moment.part === part))

  return (
    <div className="-mx-2 grid grid-cols-2 gap-x-2">
      {DAYS.map((day) => (
        <section key={day} aria-labelledby={day}>
          <h3 id={day} className="pb-2 pl-4 text-section">
            {copy.moments[day].day}
          </h3>
          <div className="flex flex-col gap-2">
            {parts.map((part) => {
              const planned = ahead.find(
                ({ moment }) => dayOf(moment) === day && moment.part === part,
              )

              return (
                <button
                  key={part}
                  type="button"
                  disabled={!planned}
                  aria-pressed={planned?.moment === chosen}
                  onClick={() => planned && onChoose(planned)}
                  className="flex h-20 w-full press items-center gap-2.5 rounded-3xl bg-card/50 px-4 text-left disabled:opacity-45 aria-pressed:bg-card aria-pressed:shadow-control [&_svg]:size-9"
                >
                  <span className="flex min-w-0 grow flex-col">
                    <span className="font-semibold">{copy.moments.parts[part]}</span>
                    <span className="text-sm text-muted-foreground">
                      {planned ? stateOf(planned, isWorn) : copy.moments.over}
                    </span>
                  </span>
                  {planned?.outlook && (
                    <>
                      <span className="font-semibold">{degrees(planned.outlook.coldest)}</span>
                      <WeatherArt {...planned.outlook} />
                    </>
                  )}
                </button>
              )
            })}
          </div>
        </section>
      ))}
    </div>
  )
}

function stateOf(planned: Planned, isWorn: MomentTilesProps['isWorn']): string | undefined {
  if (isWorn(planned)) return copy.moments.worn

  return planned.look && copy.moments.picked
}
