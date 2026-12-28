import * as z from 'zod'

/**
 * Where a wardrobe is, for the forecast. The position is kept to about 1 km, so nothing more exact is
 * ever stored or sent.
 */
export const placeSchema = z.strictObject({
  /** A place that the phone found by itself has no name. */
  name: z.string().trim().min(1).optional(),
  latitude: z.number().min(-90).max(90).transform(roundToKilometer),
  longitude: z.number().min(-180).max(180).transform(roundToKilometer),
})

export type Place = z.infer<typeof placeSchema>

function roundToKilometer(degrees: number): number {
  return Math.round(degrees * 100) / 100
}
