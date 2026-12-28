import { outlookFor, tonight, type Forecast, type HoursOutside, type Outlook } from './forecast.ts'
import type { Item } from './item.ts'
import type { Weather } from './outfit-score.ts'
import { planFor, type Conditions, type Plan } from './plan.ts'
import { ASSUMED_TEMPERATURE } from './suggestion-rules.ts'
import type { Wear } from './worn.ts'

/** What Today shows: the day it is about, its weather, and the plan for it. */
export type Day = Readonly<{
  plan: Plan
  conditions: Conditions
  /** Nothing when there is no forecast. */
  outlook: Outlook | undefined
  /**
   * Only when the hours outside are over: the plan for the other choice, which is going out tonight or
   * getting ready for tomorrow.
   */
  switched: Plan | undefined
}>

type Known = Readonly<{
  /** The clothes of the open wardrobe. */
  items: readonly Item[]
  saved: Plan
  /** Counted from today. */
  worn: readonly Wear[]
  forecast: Forecast | undefined
  outside: HoursOutside
  now: number
  /** The next midnight on this phone. */
  midnight: number
}>

export function dayFor({ items, saved, worn, forecast, outside, now, midnight }: Known): Day {
  const usual = forecast && outlookFor(forecast, outside, now)
  if (!usual) {
    const conditions = { items, weather: ASSUMED_WEATHER, worn }

    return { plan: planFor(midnight, saved), conditions, outlook: undefined, switched: undefined }
  }

  const evening = usual.isTomorrow ? tonight(forecast, now) : undefined
  const forTomorrow = { ...planFor(usual.dayEndsAt, saved), isForTonight: false }
  const forTonight = evening && { ...planFor(evening.dayEndsAt, saved), isForTonight: true }
  const isForTonight = saved.isForTonight && saved.dayEndsAt === evening?.dayEndsAt
  const outlook = isForTonight ? evening : usual

  return {
    plan: (isForTonight && forTonight) || forTomorrow,
    conditions: {
      items,
      weather: outlook,
      worn: outlook.isTomorrow ? worn.map(oneDayEarlier) : worn,
    },
    outlook,
    switched: isForTonight ? forTomorrow : forTonight,
  }
}

const oneDayEarlier = ({ pieces, daysAgo }: Wear): Wear => ({ pieces, daysAgo: daysAgo + 1 })

const ASSUMED_WEATHER: Weather = {
  coldest: ASSUMED_TEMPERATURE,
  warmest: ASSUMED_TEMPERATURE,
  sky: 'cloudy',
}
