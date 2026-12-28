/** The two addresses the app may talk to. `tools/content-security-policy.ts` has to allow each of them. */
export const FORECAST_ADDRESS = 'https://api.open-meteo.com/v1/forecast'
export const PLACES_ADDRESS = 'https://geocoding-api.open-meteo.com/v1/search'

const LONGEST_WAIT = 10_000

/** @throws when there is no connection, no answer in time, or an answer that is not a good one. */
export async function askOpenMeteo(
  address: typeof FORECAST_ADDRESS | typeof PLACES_ADDRESS,
  question: Readonly<Record<string, string>>,
  signal: AbortSignal,
): Promise<unknown> {
  const response = await fetch(`${address}?${new URLSearchParams(question).toString()}`, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(LONGEST_WAIT)]),
  })
  if (!response.ok) throw new Error(`Open-Meteo answered with ${response.status}.`)

  return response.json()
}
