import { afterEach, beforeEach, expect, test } from 'vitest'
import { cdp } from 'vitest/browser'

import { connect } from '@/data/database.ts'
import { MOCK_ITEMS } from '@/data/mock/mock-items.ts'
import { storeMockItems } from '@/data/mock/mock-wardrobe.ts'

import { startInTheMorning } from './fixtures.ts'
import { openApp } from './open-app.tsx'

/** Every other browser test runs with reduced motion, where the rails never spin. */
const setMotion = (value: 'reduce' | 'no-preference') =>
  cdp().send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value }],
  })

startInTheMorning()

beforeEach(async () => {
  await storeMockItems(await connect(), MOCK_ITEMS)
  await setMotion('no-preference')
  document.addEventListener('animationstart', holdRail)
})

afterEach(async () => {
  document.removeEventListener('animationstart', holdRail)
  await setMotion('reduce')
})

test('the rails bring the outfit, and the figure wears it once the last rail has stopped', async () => {
  const app = await openApp('/')
  await app.getByRole('button', { name: 'Suit up' }).click()

  await expect.poll(() => heldRails().length).toBeGreaterThanOrEqual(3)
  await expect.element(app.getByRole('button', { name: 'Stop' })).toBeVisible()
  await expect.element(app.getByRole('button', { name: 'Brown belt' })).not.toBeInTheDocument()

  const [lastRail, ...otherRails] = heldRails().toReversed()
  for (const rail of otherRails) rail.finish()
  await expect.element(app.getByRole('button', { name: 'Stop' })).toBeVisible()

  lastRail?.finish()
  await expect.element(app.getByRole('button', { name: 'Again' })).toBeVisible()
  await expect.element(app.getByRole('button', { name: 'Brown belt' })).toBeVisible()
})

test('a tap on Stop shows the outfit at once, and does not skip it', async () => {
  const app = await openApp('/')
  await app.getByRole('button', { name: 'Suit up' }).click()
  await expect.poll(() => heldRails().length).toBeGreaterThanOrEqual(3)
  const coming = outfitShown()

  await app.getByRole('button', { name: 'Stop' }).click()

  await expect.element(app.getByRole('button', { name: 'Again' })).toBeVisible()
  expect(coming.length).toBeGreaterThanOrEqual(3)
  expect(outfitShown()).toEqual(expect.arrayContaining(coming))
  expect(heldRails()).toEqual([])
})

test('the rail of a locked piece stands still', async () => {
  const app = await openApp('/')
  await app.getByRole('button', { name: 'Suit up' }).click()
  await app.getByRole('button', { name: 'Stop' }).click()
  await app.getByRole('button', { name: 'Brown shoes' }).click()
  await app.getByRole('button', { name: 'Lock', exact: true }).click()
  await app.getByRole('button', { name: 'Close' }).click()

  await app.getByRole('button', { name: 'Again' }).click()

  await expect.poll(() => heldRails().length).toBeGreaterThanOrEqual(2)
  const shoes = app.getByRole('button', { name: 'Brown shoes Locked' })
  await expect.element(shoes).toBeVisible()
  expect(heldRails().some((rail) => targetOf(rail)?.contains(shoes.element()))).toBe(false)
})

test('the rails bring an outfit around one item, whose own rail stands still', async () => {
  const app = await openApp('/wardrobe')
  await app.getByRole('link', { name: 'Burgundy sweater' }).click()
  await app.getByRole('button', { name: 'Suit up with this' }).click()

  await expect.element(app.getByRole('button', { name: 'Stop' })).toBeVisible()
  await expect.poll(() => heldRails().length).toBeGreaterThanOrEqual(3)
  const sweater = app.getByRole('button', { name: 'Burgundy sweater Locked' })
  await expect.element(sweater).toBeVisible()
  expect(heldRails().some((rail) => targetOf(rail)?.contains(sweater.element()))).toBe(false)

  await app.getByRole('button', { name: 'Stop' }).click()
  await expect.element(app.getByRole('button', { name: 'Again' })).toBeVisible()
})

test('Previous shows the last outfit at once, also while the rails spin', async () => {
  const app = await openApp('/')
  await app.getByRole('button', { name: 'Suit up' }).click()
  await app.getByRole('button', { name: 'Stop' }).click()
  await expect.element(app.getByRole('button', { name: 'Brown belt' })).toBeVisible()
  const first = namesShown()
  expect(first.size).toBeGreaterThan(5)

  await app.getByRole('button', { name: 'Again' }).click()
  await expect.poll(() => heldRails().length).toBeGreaterThanOrEqual(3)
  await app.getByRole('button', { name: 'Previous outfit' }).click()

  await expect.element(app.getByRole('button', { name: 'Again' })).toBeVisible()
  await expect.poll(namesShown).toEqual(first)
  expect(heldRails()).toEqual([])
})

test('the rails go on from the clothes that pass behind the bare figure', async () => {
  const app = await openApp('/')
  await expect.poll(() => document.querySelectorAll('[data-passing]').length).toBeGreaterThan(3)
  const before = [...document.querySelectorAll('[data-passing]')].map((rail) => nearestOn(rail))

  await app.getByRole('button', { name: 'Suit up' }).click()

  await expect.poll(() => heldRails().length).toBeGreaterThanOrEqual(3)
  const now = [...document.querySelectorAll('[data-rails] img')].map((picture) => placeOf(picture))
  const rollingOn = before.filter(({ src, x }) =>
    now.some((place) => place.src === src && Math.abs(place.x - x) < 5),
  )
  expect(rollingOn.length).toBe(heldRails().length)
})

/** So that a test has all the time it needs while the rails spin, on a slow computer too. */
function holdRail({ animationName, target }: AnimationEvent) {
  if (!['spin-rail', 'pass-by'].includes(animationName) || !(target instanceof Element)) return
  for (const animation of target.getAnimations()) {
    animation.pause()
    // On a slow computer the event comes late, when the rails have rolled on already.
    if (animationName === 'spin-rail') animation.currentTime = 0
  }
}

/** From the head down. */
function heldRails(): Animation[] {
  return document
    .getAnimations()
    .filter(
      (animation) =>
        animation instanceof CSSAnimation &&
        animation.animationName === 'spin-rail' &&
        animation.playState === 'paused',
    )
}

const placeOf = (picture: Element) => {
  const { left, width } = picture.getBoundingClientRect()

  return { src: picture.getAttribute('src'), x: left + width / 2 - window.innerWidth / 2 }
}

/** The picture that is nearest to the middle of the phone. */
const nearestOn = (rail: Element) =>
  [...rail.querySelectorAll('img')]
    .map((picture) => placeOf(picture))
    .reduce((nearest, place) => (Math.abs(place.x) < Math.abs(nearest.x) ? place : nearest))

const targetOf = ({ effect }: Animation) =>
  effect instanceof KeyframeEffect ? effect.target : null

const outfitShown = () =>
  [...document.querySelectorAll('main li button')]
    .filter((button) => button.checkVisibility({ visibilityProperty: true }))
    .map((button) => button.textContent)

/** Each name once, because the rails fade out behind the figure for a moment. */
const namesShown = () => new Set(outfitShown())
