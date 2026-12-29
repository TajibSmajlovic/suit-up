import { expect, test } from 'vitest'

import { dress, orderIn } from './figure.ts'
import type { Item } from './item.ts'
import { clothes } from './test-clothes.ts'

const figure = { x: 20, y: 70, width: 200, height: 240 }
const drawn = (type: Item['type']) =>
  clothes(type, { type, warmth: 'medium', waterproofing: 'none', figure })

/** Without the properties that a type does not have. */
const accessory = (type: 'belt' | 'bag', properties = {}) => clothes(type, { type, ...properties })

const top = (type: 't-shirt' | 'shirt' | 'turtleneck' | 'blazer' | 'sweater') =>
  clothes(type, { type, warmth: 'medium', figure })

const warm = (type: 'gloves' | 'scarf') => clothes(type, { type, warmth: 'medium', figure })

const legs = {
  bottom: clothes('trousers', { type: 'trousers', warmth: 'medium', figure }),
  footwear: drawn('boots'),
}

const layersOf = (...outfit: Parameters<typeof dress>) =>
  dress(...outfit)?.map(({ item, hidden }) => `${item.name}: ${hidden}`)

test('a shirt is tucked in, and the belt is over the trousers', () => {
  expect(layersOf({ ...legs, base: top('shirt') }, [accessory('belt', { figure })])).toEqual([
    'boots: shaft',
    'shirt: tucked',
    'trousers: none',
    'belt: none',
  ])
})

test('a turtleneck falls over the trousers, unless a sweater or a blazer is over it', () => {
  const base = top('turtleneck')

  expect(layersOf({ ...legs, base }, [])).toEqual([
    'boots: shaft',
    'trousers: none',
    'turtleneck: none',
  ])
  expect(layersOf({ ...legs, base, outer: drawn('coat') }, [])).toEqual([
    'boots: shaft',
    'trousers: none',
    'turtleneck: sleeves',
    'coat: none',
  ])
  expect(layersOf({ ...legs, base, middle: top('blazer') }, [])).toEqual([
    'boots: shaft',
    'turtleneck: covered',
    'trousers: none',
    'blazer: none',
  ])
})

test('a vest leaves the sleeves below it visible, and a coat does not', () => {
  const base = top('shirt')

  expect(layersOf({ ...legs, base, outer: drawn('vest') }, [])).toContain('shirt: tucked')
  expect(layersOf({ ...legs, base, outer: drawn('coat') }, [])).toContain('shirt: covered')
  expect(layersOf({ ...legs, base, middle: top('sweater'), outer: drawn('vest') }, [])).toEqual([
    'boots: shaft',
    'shirt: covered',
    'trousers: none',
    'sweater: none',
    'vest: none',
  ])
  expect(layersOf({ ...legs, base, middle: top('sweater'), outer: drawn('coat') }, [])).toEqual([
    'boots: shaft',
    'shirt: covered',
    'trousers: none',
    'sweater: sleeves',
    'coat: none',
  ])
})

test('one piece without a drawing keeps the outfit off the figure, and an accessory only itself', () => {
  const base = top('t-shirt')
  const photo = clothes('photo', { type: 't-shirt', warmth: 'medium' })

  expect(dress({ ...legs, base: photo }, [])).toBeUndefined()
  expect(layersOf({ ...legs, base }, [accessory('belt', { figure }), accessory('bag')])).toEqual([
    'boots: shaft',
    't-shirt: tucked',
    'trousers: none',
    'belt: none',
  ])
})

test('the cuffs of the gloves go into a wide sleeve and over a narrow one', () => {
  const outfit = { ...legs, base: top('shirt'), middle: top('sweater') }
  const gloves = warm('gloves')

  expect(layersOf({ ...outfit, outer: drawn('coat') }, [gloves])?.slice(-2)).toEqual([
    'gloves: cuffs',
    'coat: none',
  ])
  expect(layersOf(outfit, [gloves])?.slice(-2)).toEqual(['sweater: none', 'gloves: none'])
  expect(layersOf({ ...outfit, outer: drawn('vest') }, [gloves])?.slice(-2)).toEqual([
    'vest: none',
    'gloves: none',
  ])
})

test('a scarf is over the coat and goes behind the neck', () => {
  const outfit = { ...legs, base: top('shirt'), outer: drawn('coat') }

  expect(layersOf(outfit, [warm('scarf')])?.slice(-2)).toEqual(['coat: none', 'scarf: back'])
})

test('the clothes are put on from the inside out, and the accessories after them', () => {
  const coat = drawn('coat')
  const scarf = warm('scarf')
  const gloves = warm('gloves')
  const outfit = { ...legs, base: top('shirt'), middle: top('sweater'), outer: coat }
  const layers = dress(outfit, [scarf, gloves]) ?? []

  const worn = [legs.footwear, outfit.base, legs.bottom, outfit.middle, coat]
  expect(worn.map((item) => orderIn(layers, item))).toEqual([0, 1, 2, 3, 4])
  // The coat goes over the cuffs of the gloves, and the scarf over the coat.
  expect([gloves, scarf].map((item) => orderIn(layers, item))).toEqual([0, 1])
})
