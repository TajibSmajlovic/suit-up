import { mutationOptions, queryOptions } from '@tanstack/react-query'

import { hoursOutsideSchema, USUAL_HOURS, type HoursOutside } from '@/domain/forecast.ts'

/** A habit of who carries this phone, so it does not travel with a backup of the clothes. */
const HOURS_OUTSIDE = 'suitup-hours-outside'

export const hoursOutsideQuery = queryOptions({
  queryKey: ['hours-outside'],
  queryFn: (): HoursOutside => {
    const saved: unknown = JSON.parse(localStorage.getItem(HOURS_OUTSIDE) ?? 'null')

    return hoursOutsideSchema.safeParse(saved).data ?? USUAL_HOURS
  },
})

export const saveHoursOutsideMutation = mutationOptions({
  mutationFn: async (hours: HoursOutside) =>
    localStorage.setItem(HOURS_OUTSIDE, JSON.stringify(hours)),
  onSuccess: (_result, _hours, _context, { client }) =>
    client.invalidateQueries({ queryKey: hoursOutsideQuery.queryKey }),
})
