import type { Outlook } from '@/domain/forecast.ts'
import { copy } from '@/lib/copy.ts'
import { degrees } from '@/lib/degrees.ts'

/** `3°, rain from 15:00` */
export const headline = (outlook: Outlook): string =>
  `${degrees(outlook.coldest)}, ${conditions(outlook)}`

/** `rain from 15:00`, or how the sky is. */
export function conditions({ sky, wet, from, to }: Outlook): string {
  return wet ? wetText(wet, { from, to }) : copy.weather.skies[sky]
}

/** `3 to 7°` */
export function temperatures({ coldest, warmest }: Outlook): string {
  const [low, high] = [degrees(coldest), degrees(warmest)]

  return low === high ? low : copy.weather.range(low.replace('°', ''), high)
}

export const clock = (hour: number): string => `${hour}:00`

function wetText(
  { kind, from, to }: NonNullable<Outlook['wet']>,
  outside: Pick<Outlook, 'from' | 'to'>,
): string {
  const name = copy.weather.wet[kind]

  if (from > outside.from) return copy.weather.wetFrom(name, clock(from))
  return to < outside.to ? copy.weather.wetUntil(name, clock(to)) : name
}
