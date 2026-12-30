import { expect, test } from 'vitest'

import { momentsAhead } from './moment.ts'

const newYearsEve = { yesterday: '2026-12-30', today: '2026-12-31', tomorrow: '2027-01-01' }
const outside = { from: 8, to: 18 }

const namesAt = (hour: number, hours = outside) =>
  momentsAhead({ ...newYearsEve, hour }, hours).map(({ day, part }) => `${day} ${part}`)

test('today loses each part when it is over, and tomorrow has both', () => {
  const tomorrow = ['2027-01-01 day', '2027-01-01 night']

  expect(namesAt(0)).toEqual(['2026-12-31 day', '2026-12-31 night', ...tomorrow])
  expect(namesAt(17)).toEqual(['2026-12-31 day', '2026-12-31 night', ...tomorrow])
  expect(namesAt(18)).toEqual(['2026-12-31 night', ...tomorrow])
  expect(namesAt(23)).toEqual(['2026-12-31 night', ...tomorrow])
})

test('the night lasts from the end of the hours outside to midnight', () => {
  const [, tonight] = momentsAhead({ ...newYearsEve, hour: 9 }, { from: 9, to: 21 })

  expect(tonight).toMatchObject({ part: 'night', isTomorrow: false, hours: { from: 21, to: 24 } })
})

test('there is no night when the hours outside last until midnight', () => {
  expect(namesAt(20, { from: 12, to: 24 })).toEqual(['2026-12-31 day', '2027-01-01 day'])
})
