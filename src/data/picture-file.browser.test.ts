import { expect, test } from 'vitest'

import { makeSmall, shrinkPicture } from './picture-file.ts'

test('a large photo becomes small enough to keep, with the same shape', async () => {
  const photo = await draw({ width: 3000, height: 4000 })

  const picture = await shrinkPicture(photo)

  expect(await sizeOf(picture)).toEqual({ width: 750, height: 1000 })
  expect(picture?.type).toBe('image/webp')
})

test('a small drawing keeps its size and its transparent background', async () => {
  const drawing = await draw({ width: 40, height: 20 })

  const picture = await shrinkPicture(drawing)

  expect(await sizeOf(picture)).toEqual({ width: 40, height: 20 })
  expect(await opacityOfCorner(picture)).toBe(0)
})

test('a file that is not a picture is refused', async () => {
  expect(
    await shrinkPicture(new File(['Hello'], 'photo.jpg', { type: 'image/jpeg' })),
  ).toBeUndefined()
})

test('a small copy keeps its shape and its transparent background', async () => {
  const small = await makeSmall(await draw({ width: 1000, height: 500 }))

  expect(await sizeOf(small)).toEqual({ width: 720, height: 360 })
  expect(await opacityOfCorner(small)).toBe(0)
})

/** A blue dot in the middle of nothing. */
async function draw({ width, height }: { width: number; height: number }): Promise<Blob> {
  const canvas = new OffscreenCanvas(width, height)
  const context = canvas.getContext('2d')
  if (!context) throw new Error('There is nothing to draw on.')
  context.fillStyle = 'blue'
  context.fillRect(width / 4, height / 4, width / 2, height / 2)

  return canvas.convertToBlob({ type: 'image/png' })
}

async function sizeOf(picture: Blob | undefined) {
  if (!picture) return undefined
  const { width, height } = await createImageBitmap(picture)

  return { width, height }
}

async function opacityOfCorner(picture: Blob | undefined) {
  if (!picture) return undefined
  const image = await createImageBitmap(picture)
  const context = new OffscreenCanvas(image.width, image.height).getContext('2d')
  context?.drawImage(image, 0, 0)

  return context?.getImageData(0, 0, 1, 1).data[3]
}
