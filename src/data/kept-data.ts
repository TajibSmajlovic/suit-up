import { queryOptions } from '@tanstack/react-query'

/**
 * Without this the browser may clear everything when the phone runs out of space. Chrome decides by itself,
 * and says yes sooner to an app that is installed or often used, so it is worth asking again.
 *
 * @returns whether the phone keeps the clothes.
 */
export async function askToKeepData(): Promise<boolean> {
  return navigator.storage.persist()
}

/** Asked again each time a screen shows the answer, because it can change after the app is installed. */
export const isKeptQuery = queryOptions({
  queryKey: ['is-kept'],
  queryFn: askToKeepData,
  staleTime: 0,
})
