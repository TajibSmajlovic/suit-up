import { useState, type ReactNode } from 'react'

import { figureHeightIn, SMALLEST_FIGURE } from './stage.ts'

/**
 * Takes the free room of the screen and says how tall the figure can be in it. The room does not depend on what stands
 * in it, so the bare figure and the dressed one are equally tall.
 */
export function FigureRoom({ children }: { children: (figureHeight: number) => ReactNode }) {
  const [figureHeight, setFigureHeight] = useState<number>()

  const follow = (room: HTMLDivElement) => {
    const measure = () => setFigureHeight(figureHeightIn(room.clientWidth, room.clientHeight))
    // At once, so the first picture on the screen already has the right size.
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(room)

    return () => observer.disconnect()
  }

  return (
    <div
      ref={follow}
      className="isolate -mx-6 mt-3 grid grow content-center contain-size"
      style={{ minHeight: SMALLEST_FIGURE }}
    >
      {figureHeight !== undefined && children(figureHeight)}
    </div>
  )
}
