import type { Outlook } from '@/domain/forecast.ts'
import { copy } from '@/lib/copy.ts'

/** `3°, rain from 15:00`, by the coldest hour, because that is what one dresses for. */
export function headline({ coldest, sky, wet, from, to }: Outlook): string {
  return `${degrees(coldest)}°, ${wet ? wetText(wet, { from, to }) : copy.weather.skies[sky]}`
}

/** `3 to 7°` */
export function temperatures({ coldest, warmest }: Outlook): string {
  const [low, high] = [degrees(coldest), degrees(warmest)]

  return low === high ? `${low}°` : copy.weather.range(low, `${high}°`)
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

function degrees(temperature: number): string {
  return String(Math.round(temperature)).replace('-', '−')
}
