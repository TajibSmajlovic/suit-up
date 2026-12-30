import * as z from 'zod'

import type { HoursOutside } from './forecast.ts'

/** In the order in which they come. */
export const PARTS = ['day', 'night'] as const

export type Part = (typeof PARTS)[number]

/** One part of one day. An outfit is for one of these, both in the plan and in the history. */
export const momentSchema = z.strictObject({
  /** On the calendar of the phone, such as `2026-12-28`. */
  day: z.iso.date(),
  part: z.enum(PARTS),
})

export type Moment = z.infer<typeof momentSchema>

/** A part of today or tomorrow that is not over, with the hours that count in it. */
export type MomentAhead = Moment & Readonly<{ isTomorrow: boolean; hours: HoursOutside }>

/** The days and the hour that the phone shows. */
export type Clock = Readonly<Record<'yesterday' | 'today' | 'tomorrow', string> & { hour: number }>

export const isSameMoment = (one: Moment, other: Moment): boolean =>
  one.day === other.day && one.part === other.part

/** The night takes what the hours outside leave of the day, which can be nothing. */
export function momentsAhead(
  { today, tomorrow, hour }: Clock,
  outside: HoursOutside,
): MomentAhead[] {
  const hoursOf = { day: outside, night: { from: outside.to, to: 24 } }

  return [false, true].flatMap((isTomorrow) =>
    PARTS.flatMap((part) => {
      const hours = hoursOf[part]
      const isOver = hours.from === hours.to || (!isTomorrow && hours.to <= hour)

      return isOver ? [] : [{ day: isTomorrow ? tomorrow : today, part, isTomorrow, hours }]
    }),
  )
}
