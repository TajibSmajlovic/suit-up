import { readFileSync } from 'node:fs'

import { expect, test } from 'vitest'

const TEXT = 4.5
const CONTROL = 3

const colors = readThemeColors()

test.for([
  ['foreground', 'background', TEXT],
  ['card-foreground', 'card', TEXT],
  ['muted-foreground', 'background', TEXT],
  ['muted-foreground', 'card', TEXT],
  ['primary-foreground', 'primary', TEXT],
  ['secondary-foreground', 'secondary', TEXT],
  ['brand-foreground', 'brand', TEXT],
  ['brand', 'card', TEXT],
  ['brand-foreground', 'brand-light', CONTROL],
  ['disabled-foreground', 'disabled', TEXT],
  ['input', 'background', CONTROL],
  ['input', 'card', CONTROL],
] as const)('%s on %s has a contrast of at least %d', ([front, back, minimum]) => {
  expect(contrast(colorOf(front), colorOf(back))).toBeGreaterThanOrEqual(minimum)
})

function readThemeColors(): Map<string, string> {
  const css = readFileSync('src/app.css', 'utf8')
  const declarations = css.matchAll(/^\s*--([a-z-]+): (#[0-9a-f]{6});$/gm)

  return new Map(Array.from(declarations, ([, name = '', color = '']) => [name, color]))
}

function colorOf(name: string): string {
  const color = colors.get(name)
  if (!color) throw new Error(`src/app.css has no color named --${name}.`)

  return color
}

/** Contrast ratio from WCAG 2.2. */
function contrast(first: string, second: string): number {
  const [lighter = 0, darker = 0] = [luminance(first), luminance(second)].toSorted((a, b) => b - a)

  return (lighter + 0.05) / (darker + 0.05)
}

function luminance(color: string): number {
  const [red = 0, green = 0, blue = 0] = [1, 3, 5].map((start) => {
    const channel = Number.parseInt(color.slice(start, start + 2), 16) / 255

    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })

  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}
