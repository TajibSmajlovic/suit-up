/** Enough for the largest picture on the phone's screen, and small enough to scroll through 120 of them. */
const LONGEST_SIDE = 1000

/**
 * Makes a picture from the camera or gallery small enough to keep. Drawing it again also drops what the
 * file says about itself, such as the place where a photo was taken.
 *
 * @returns nothing when the file is not a picture.
 */
export async function shrinkPicture(file: Blob): Promise<Blob | undefined> {
  const url = URL.createObjectURL(file)
  try {
    const picture = new Image()
    picture.src = url
    const isPicture = await picture.decode().then(
      () => true,
      () => false,
    )

    return isPicture ? await redraw(picture) : undefined
  } finally {
    URL.revokeObjectURL(url)
  }
}

async function redraw(picture: HTMLImageElement): Promise<Blob> {
  const { naturalWidth, naturalHeight } = picture
  const scale = Math.min(1, LONGEST_SIDE / Math.max(naturalWidth, naturalHeight))
  const canvas = new OffscreenCanvas(
    Math.max(1, Math.round(naturalWidth * scale)),
    Math.max(1, Math.round(naturalHeight * scale)),
  )

  const context = canvas.getContext('2d')
  if (!context) throw new Error('This browser cannot draw a picture.')
  context.imageSmoothingQuality = 'high'
  context.drawImage(picture, 0, 0, canvas.width, canvas.height)

  return canvas.convertToBlob({ type: 'image/webp', quality: 0.85 })
}
