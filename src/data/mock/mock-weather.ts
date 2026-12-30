import { forgetForecasts, requestForecast, saveForecast } from '../forecast.ts'
import { FORECAST_ADDRESS, PLACES_ADDRESS } from '../open-meteo.ts'
import { MOCK_WARDROBES } from './mock-items.ts'

const HOUR = 3_600_000

type Weather = {
  /** What it feels like at 5 in the morning and at 15. */
  coldest: number
  warmest: number
  cloudCover: number
  /** The hours in which it falls, and the WMO code of it. */
  falling?: { from: number; to: number; code: number }
}

const WEATHERS = {
  rain: { coldest: 1, warmest: 7, cloudCover: 90, falling: { from: 15, to: 21, code: 61 } },
  snow: { coldest: -7, warmest: -1, cloudCover: 95, falling: { from: 0, to: 24, code: 73 } },
  cold: { coldest: -16, warmest: -6, cloudCover: 10 },
  mild: { coldest: 9, warmest: 17, cloudCover: 60 },
  heat: { coldest: 20, warmest: 37, cloudCover: 5 },
} as const satisfies Record<string, Weather>

type WeatherName = keyof typeof WEATHERS
/** `failed` has never had a forecast. `outdated` has yesterday's. */
type MockWeather = WeatherName | 'failed' | 'outdated'

/** Remembers for one browser tab which weather it started with. */
const STARTED_WITH = 'suitup-mock-weather'

const isWeather = (name: string): name is WeatherName => Object.hasOwn(WEATHERS, name)
const isMockWeather = (name: string): name is MockWeather =>
  isWeather(name) || name === 'failed' || name === 'outdated'

/** Open any screen with `?weather=<name>` to get that weather. */
export async function startMockWeather(): Promise<void> {
  const startedWith = sessionStorage.getItem(STARTED_WITH)
  const requested = new URLSearchParams(window.location.search).get('weather')
  const name = requested ?? startedWith ?? 'rain'
  if (!isMockWeather(name)) {
    const names = [...Object.keys(WEATHERS), 'failed', 'outdated'].join(', ')
    throw new Error(`There is no mock weather named ${name}. Use one of: ${names}.`)
  }

  if (name !== startedWith) forgetForecasts()
  sessionStorage.setItem(STARTED_WITH, name)
  await mockWeather(name)
}

/**
 * From now on, Open-Meteo and the location of the phone are made up.
 *
 * @param after Open-Meteo gives no answer before this.
 */
export async function mockWeather(name: MockWeather, after?: Promise<void>): Promise<void> {
  if (name === 'outdated') await saveYesterdaysForecasts()
  mockOutside(isWeather(name) ? name : undefined, after)
}

async function saveYesterdaysForecasts(): Promise<void> {
  mockOutside('rain')
  await Promise.all(
    MOCK_WARDROBES.map(async ({ place }) => {
      const forecast = await requestForecast(place, AbortSignal.timeout(1000))
      saveForecast(place, { forecast, receivedAt: Date.now() - 14 * HOUR })
    }),
  )
}

const realFetch = window.fetch.bind(window)

/** Without a weather there is no connection, and the phone does not say where it is. */
function mockOutside(weather: WeatherName | undefined, after?: Promise<void>): void {
  window.fetch = async (input, init) => {
    const { origin, pathname, searchParams } = new URL(
      input instanceof Request ? input.url : input,
      window.location.href,
    )
    const address = origin + pathname
    if (address !== FORECAST_ADDRESS && address !== PLACES_ADDRESS) return realFetch(input, init)
    await after
    if (!weather) throw new TypeError('Failed to fetch')

    return Response.json(
      address === PLACES_ADDRESS
        ? answerPlaces(searchParams.get('name') ?? '')
        : answerForecast(WEATHERS[weather], Number(searchParams.get('latitude'))),
    )
  }

  Object.defineProperty(navigator, 'geolocation', {
    configurable: true,
    value: {
      getCurrentPosition(onFound: (position: object) => void, onError: () => void) {
        if (weather) onFound({ coords: { latitude: 48.208_49, longitude: 16.372_08 } })
        else onError()
      },
    },
  })
}

/** The same weather every day, on the clock of this computer. */
function answerForecast(weather: Weather, latitude: number) {
  const { coldest, warmest, cloudCover, falling } = weather
  const midnight = new Date().setHours(0, 0, 0, 0)
  const hours = Array.from({ length: 72 }, (_, index) => index)
  // Two wardrobes never have the same weather, because it is warmer in the south.
  const difference = Math.round((48 - latitude) * 3)
  // What falls in an hour is given for its end.
  const falls = (hour: number) =>
    falling && (hour - 1) % 24 >= falling.from && (hour - 1) % 24 < falling.to

  return {
    utc_offset_seconds: new Date().getTimezoneOffset() * -60,
    hourly: {
      time: hours.map((hour) => (midnight + hour * HOUR) / 1000),
      apparent_temperature: hours.map((hour) => {
        const share = Math.max(0, 1 - Math.abs((hour % 24) - 15) / 10)

        return Math.round((coldest + (warmest - coldest) * share) * 10) / 10 + difference
      }),
      precipitation: hours.map((hour) => (falls(hour) ? 0.8 : 0)),
      weather_code: hours.map((hour) => (falls(hour) ? falling?.code : 3)),
      cloud_cover: hours.map(() => cloudCover),
      is_day: hours.map((hour) => (hour % 24 >= 7 && hour % 24 < 17 ? 1 : 0)),
    },
  }
}

/** Two of them have the same name, and one has a very long one. */
const PLACES = [
  ['Vienna', 'State of Vienna', 48.208_49, 16.372_08],
  ['Graz', 'Styria', 47.066_67, 15.45],
  ['Salzburg', 'Salzburg', 47.799_41, 13.043_99],
  ['Sankt Georgen', 'Burgenland', 47.85, 16.55],
  ['Sankt Georgen', 'Styria', 47.207, 14.482],
  ['Sankt Georgen an der Stiefing', 'Styria', 46.873, 15.579],
].map(([name, admin1, latitude, longitude], id) => ({
  id,
  name: String(name),
  admin1,
  country: 'Austria',
  latitude,
  longitude,
}))

function answerPlaces(name: string) {
  const results = PLACES.filter((place) => place.name.toLowerCase().startsWith(name.toLowerCase()))

  return results.length > 0 ? { results } : {}
}
