import { outlookFor, type Forecast, type HoursOutside, type Outlook } from './forecast.ts'
import type { Item } from './item.ts'
import { isSameMoment, momentsAhead, type Clock, type MomentAhead, type Part } from './moment.ts'
import type { Weather } from './outfit-score.ts'
import {
  lookFor,
  planFor,
  plannedPieces,
  type Conditions,
  type Look,
  type Plan,
  type Plans,
} from './plan.ts'
import type { Preferences } from './preferences.ts'
import { ASSUMED_TEMPERATURE } from './suggestion-rules.ts'
import type { Wear } from './worn.ts'

/** One part of today or tomorrow, its weather, and the plan for it. */
export type Planned = Readonly<{
  moment: MomentAhead
  plan: Plan
  conditions: Conditions
  /** Nothing when there is no forecast. */
  outlook: Outlook | undefined
  /** Nothing before Suit up. */
  look: Look | undefined
}>

/** What Today shows, and everything else that can be planned. */
export type Day = Planned & Readonly<{ ahead: readonly Planned[] }>

type WearInPart = Wear & Readonly<{ part: Part }>

type Known = Readonly<{
  /** The clothes of the open wardrobe. */
  items: readonly Item[]
  preferences?: Preferences | undefined
  saved: Plans
  /** Counted from today. */
  worn: readonly WearInPart[]
  forecast: Forecast | undefined
  outside: HoursOutside
  clock: Clock
  now: number
}>

export function dayFor({
  items,
  preferences,
  saved,
  worn,
  forecast,
  outside,
  clock,
  now,
}: Known): Day {
  const ahead = momentsAhead(clock, outside).map((moment): Planned => {
    const outlook = forecast && outlookFor(forecast, moment, now)
    const plan = planFor(moment, saved)
    const conditions = {
      preferences,
      items,
      weather: outlook ?? ASSUMED_WEATHER,
      ...wearBefore(moment, { worn, plans: saved.plans, today: clock.today }),
    }

    return { moment, plan, conditions, outlook, look: lookFor(plan, conditions) }
  })
  const { opened } = saved
  const chosen =
    ahead.find(({ moment }) => opened?.on === clock.today && isSameMoment(moment, opened)) ??
    // After daytime hours, open tomorrow unless tonight already has an outfit.
    ahead.find(({ moment, look }) => moment.part === 'day' || look)
  if (!chosen) throw new Error('Tomorrow always has a day.')

  return { ...chosen, ahead }
}

type Lately = Readonly<{ worn: readonly WearInPart[]; plans: readonly Plan[]; today: string }>

/** For the days up to this moment, a plan counts as worn until something else is confirmed. */
function wearBefore(
  moment: MomentAhead,
  { worn, plans, today }: Lately,
): Pick<Conditions, 'worn' | 'seenTops'> {
  const planned = plans.flatMap((plan): WearInPart[] => {
    const pieces = plannedPieces(plan)
    const isBefore = plan.day >= today && plan.day <= moment.day && !isSameMoment(plan, moment)
    const isSettled =
      plan.day === today && worn.some(({ daysAgo, part }) => daysAgo === 0 && part === plan.part)
    if (!pieces || !isBefore || isSettled) return []

    return [
      {
        pieces,
        planned: true,
        accessories: [],
        part: plan.part,
        daysAgo: plan.day === moment.day ? 0 : 1,
      },
    ]
  })
  const confirmed = worn.map((wear) => ({
    ...wear,
    daysAgo: wear.daysAgo + Number(moment.isTomorrow),
  }))
  const lately = [...confirmed, ...planned]

  return {
    worn: lately,
    seenTops: lately
      .filter(({ daysAgo, part }) => daysAgo === 0 && part !== moment.part)
      .flatMap(({ pieces: { base, middle } }) => [base, middle].flatMap((id) => id ?? [])),
  }
}

const ASSUMED_WEATHER: Weather = {
  coldest: ASSUMED_TEMPERATURE,
  warmest: ASSUMED_TEMPERATURE,
  sky: 'cloudy',
}
