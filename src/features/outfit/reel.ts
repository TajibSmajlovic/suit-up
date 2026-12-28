import type { ItemId } from '@/domain/item.ts'

/** Something of the wardrobe on a rail, counted from the middle once the rail has stopped. */
export type ReelCell<Piece> = Readonly<{ position: number; piece: Piece }>

/** From what was in the middle before, and how many cells the rail moves. */
export type Turn = Readonly<{ from: ItemId | undefined; steps: number }>

/**
 * The clothes of one slot go round like the picture strip of a slot machine. Only the start and the end follow
 * the order of the wardrobe. What is left out between them passes too fast to be missed.
 *
 * @param turn Nothing for a rail that stands still.
 * @returns the cells to the left of the chosen piece first, then the piece itself and the one after it.
 */
export function reelOf<Piece extends { id: ItemId }>(
  clothes: readonly Piece[],
  chosen: Piece,
  turn?: Turn,
): ReelCell<Piece>[] {
  const end = clothes.findIndex(({ id }) => id === chosen.id)
  if (end === -1 || clothes.length === 1) return [{ position: 0, piece: chosen }]

  const steps = turn?.steps ?? 0
  const start = clothes.findIndex(({ id }) => id === turn?.from)
  const cells: ReelCell<Piece>[] = []
  for (let position = -steps - 1; position <= 1; position += 1) {
    const isStart = start !== -1 && position < -steps / 2
    const index = isStart ? start + steps + position : end + position
    const piece = clothes.at(index % clothes.length)
    if (piece) cells.push({ position, piece })
  }

  return cells
}
