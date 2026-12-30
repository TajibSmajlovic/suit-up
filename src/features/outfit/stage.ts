import type { RailStarts } from '@/data/plan.ts'
import { FIGURE } from '@/domain/figure.ts'
import { MAIN_SLOTS, type MainSlot } from '@/domain/item-types.ts'
import { itemIdSchema, type FigurePlace } from '@/domain/item.ts'

/**
 * Where a piece is on its rail and where it is on the figure, both in px. The two share one box on the screen, so a
 * piece can go from one to the other. The clothes are pictures, so nothing here grows with the text size.
 */

/** As tall as five rails. On a smaller screen the page scrolls. */
export const SMALLEST_FIGURE = 460

/** What the names need on each side of the figure. */
const NAMES_WIDTH = 88

/** What the button for the day needs above the figure, so that it never covers a hat. */
export const SPACE_ABOVE = 34

/** The figure fills the room below that button, for as long as the names still fit beside it. */
export function figureHeightIn(width: number, height: number): number {
  const widest = width - 2 * NAMES_WIDTH
  const tallest = Math.min(height - SPACE_ABOVE, widest * (FIGURE.height / FIGURE.width))

  return Math.max(SMALLEST_FIGURE, tallest)
}

/** The middle column of the rails, as wide as `rail-cell` in src/motion.css. */
const PIECE_WIDTH = 120

/** Trousers need the most room, footwear the least. */
export const RAIL_HEIGHTS: Record<MainSlot, number> = {
  outer: 96,
  middle: 88,
  base: 88,
  bottom: 112,
  footwear: 72,
}

const SMALLEST_GAP = 8

type Rails = Readonly<{ height: number; tops: Partial<Record<MainSlot, number>> }>

/** Shares the free room between the rails. In the place of the figure, they take as much of it as the figure does. */
export function placeRails(slots: readonly MainSlot[], figureHeight: number | undefined): Rails {
  const clothes = slots.reduce((sum, slot) => sum + RAIL_HEIGHTS[slot], 0)
  const height = figureHeight ?? clothes + SMALLEST_GAP * (slots.length + 1)
  const gap = (height - clothes) / (slots.length + 1)

  const tops: Partial<Record<MainSlot, number>> = {}
  let top = gap
  for (const slot of slots) {
    tops[slot] = top
    top += RAIL_HEIGHTS[slot] + gap
  }

  return { height, tops }
}

type Size = Readonly<{ width: number; height: number }>

/** How large a piece is in the middle of its rail. Without a place on the figure, its shape is not known. */
export function sizeOnRail(slot: MainSlot, figure: FigurePlace | undefined): Size {
  const room = { width: PIECE_WIDTH, height: RAIL_HEIGHTS[slot] }
  if (!figure) return room

  const scale = Math.min(room.width / figure.width, room.height / figure.height)

  return { width: figure.width * scale, height: figure.height * scale }
}

type Move = Readonly<{ x: number; y: number; scale: number }>

type OnRail = Readonly<{ slot: MainSlot; top: number }>

/** From the middle of a rail to the place on the figure. */
export function moveToFigure(rail: OnRail, figure: FigurePlace, figureHeight: number): Move {
  const figureScale = figureHeight / FIGURE.height
  const middle = { x: figure.x + figure.width / 2, y: figure.y + figure.height / 2 }

  return {
    x: (middle.x - FIGURE.width / 2) * figureScale,
    y: middle.y * figureScale - (rail.top + RAIL_HEIGHTS[rail.slot] / 2),
    scale: (figure.height * figureScale) / sizeOnRail(rail.slot, figure).height,
  }
}

/** Resolves once every piece is back on its rail. At once when there is no outfit on the screen. */
export async function piecesOnRails(): Promise<void> {
  const rails = document.querySelector('[data-rails]')
  const moves = rails
    ?.getAnimations({ subtree: true })
    .filter((animation) => animation instanceof CSSTransition)

  // A move is also settled when it was cut short, such as by leaving the screen.
  await Promise.allSettled((moves ?? []).map(({ finished }) => finished))
}

/** Where the clothes that pass behind the bare figure are right now. Empty when it is not on the screen. */
export function clothesPassing(): RailStarts {
  return Object.fromEntries(
    MAIN_SLOTS.flatMap((slot) => {
      const rail = document.querySelector<HTMLElement>(`[data-passing='${slot}']`)
      if (!rail) return []

      const [nearest] = [...rail.querySelectorAll<HTMLElement>('[data-piece]')]
        .map((piece) => ({
          id: itemIdSchema.parse(piece.dataset['piece']),
          shift: middleOf(piece) - middleOf(rail),
        }))
        .toSorted((one, other) => Math.abs(one.shift) - Math.abs(other.shift))

      return nearest ? [[slot, { ...nearest, top: rail.offsetTop }]] : []
    }),
  )
}

function middleOf(element: Element): number {
  const { left, width } = element.getBoundingClientRect()

  return left + width / 2
}
