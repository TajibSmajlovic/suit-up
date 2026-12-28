import type * as z from 'zod'

import { parseJson } from '@/domain/parse-json.ts'

/**
 * What `localStorage` has under this key.
 *
 * @returns nothing when there is none, when it is damaged, or when an older version of the app wrote it
 *   in another shape.
 */
export function readSaved<Value>(key: string, schema: z.ZodType<Value>): Value | undefined {
  return schema.safeParse(parseJson(localStorage.getItem(key) ?? '')).data
}
