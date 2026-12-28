/** Enough for the largest picture on the phone's screen, and small enough to scroll through 120 of them. */
const LONGEST_SIDE = 1000

/** As tall as the tallest rail of an outfit, on a screen with three points to a pixel. */
const SMALL_HEIGHT = 360

/** Pictures are compared this small, where saving one again leaves no trace and another drawing does. */
const COMPARED_SIDE = 32
/** Out of 255, for one color of one point. */
const VISIBLE_DIFFERENCE = 24

/**
 * Makes a picture from the camera or gallery small enough to keep. Drawing it again also drops what the
 * file says about itself, such as the place where a photo was taken.
 *
 * @returns nothing when the file is not a picture.
 */
export async function shrinkPicture(file: Blob): Promise<Blob | undefined> {
  const canvas = await redraw(file)

  return canvas?.convertToBlob({ type: 'image/webp', quality: 0.85 })
}

/**
 * For where many pictures move at once: a phone takes too long to unpack them in their full size. The browser
 * does this beside the app, so nothing stutters meanwhile.
 *
 * @returns the picture as it was when the browser cannot do that with it, as with an SVG.
 */
export async function makeSmall(picture: Blob): Promise<Blob> {
  try {
    const small = await createImageBitmap(picture, {
      resizeHeight: SMALL_HEIGHT,
      resizeQuality: 'high',
    })
    const context = startCanvas(small.width, small.height)
    context.drawImage(small, 0, 0)
    small.close()

    return await context.canvas.convertToBlob({ type: 'image/webp', quality: 0.85 })
  } catch {
    return picture
  }
}

/** @returns nothing when the file is broken. */
export async function loadPicture(file: Blob): Promise<HTMLImageElement | null> {
  const picture = new Image()
  picture.src = URL.createObjectURL(file)
  try {
    await picture.decode()

    return picture
  } catch {
    URL.revokeObjectURL(picture.src)

    return null
  }
}

/** Two files can hold the same picture, because the app saves every picture in its own way. */
export async function looksSame(one: Blob, other: Blob): Promise<boolean> {
  const [points, otherPoints] = await Promise.all([readPoints(one), readPoints(other)])
  if (!points || !otherPoints) return false

  return points.every(
    (value, index) => Math.abs(value - (otherPoints[index] ?? 0)) < VISIBLE_DIFFERENCE,
  )
}

async function readPoints(file: Blob): Promise<Uint8ClampedArray | undefined> {
  const picture = await redraw(file)
  if (!picture) return undefined

  const context = startCanvas(COMPARED_SIDE, COMPARED_SIDE)
  // What lies under a transparent point differs from file to file, and nobody sees it.
  context.fillStyle = 'white'
  context.fillRect(0, 0, COMPARED_SIDE, COMPARED_SIDE)
  context.drawImage(picture, 0, 0, COMPARED_SIDE, COMPARED_SIDE)

  return context.getImageData(0, 0, COMPARED_SIDE, COMPARED_SIDE).data
}

/** The picture in the size in which the app keeps it. */
async function redraw(file: Blob): Promise<OffscreenCanvas | undefined> {
  const picture = await decode(file)
  if (!picture) return undefined

  const { naturalWidth, naturalHeight } = picture
  const scale = Math.min(1, LONGEST_SIDE / Math.max(naturalWidth, naturalHeight))
  const width = Math.max(1, Math.round(naturalWidth * scale))
  const height = Math.max(1, Math.round(naturalHeight * scale))
  const context = startCanvas(width, height)
  context.drawImage(picture, 0, 0, width, height)

  return context.canvas
}

async function decode(file: Blob): Promise<HTMLImageElement | undefined> {
  const url = URL.createObjectURL(file)
  try {
    const picture = new Image()
    picture.src = url
    await picture.decode()

    return picture
  } catch {
    return undefined
  } finally {
    URL.revokeObjectURL(url)
  }
}

function startCanvas(width: number, height: number): OffscreenCanvasRenderingContext2D {
  const context = new OffscreenCanvas(width, height).getContext('2d')
  if (!context) throw new Error('This browser cannot draw a picture.')
  context.imageSmoothingQuality = 'high'

  return context
}
