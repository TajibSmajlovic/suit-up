import { useQuery } from '@tanstack/react-query'
import type { ComponentProps } from 'react'

import { Picture } from '@/components/picture.tsx'
import { imageQuery, type Pictures } from '@/data/items.ts'
import type { ImageId, Item } from '@/domain/item.ts'

type ItemPictureProps = Omit<ComponentProps<typeof Picture>, 'blob'> & { imageId: ImageId }

export function ItemPicture({ imageId, ...props }: ItemPictureProps) {
  const { data: picture } = useQuery(imageQuery(imageId))

  return picture && <Picture blob={picture} {...props} />
}

type DraftPictureProps = ItemPictureProps & { newPictures: Pictures }

/** The picture of an item that is not saved yet, so the picture may not be stored either. */
export function DraftPicture({ newPictures, ...props }: DraftPictureProps) {
  const { imageId, ...imageProps } = props
  const newPicture = newPictures.get(imageId)

  return newPicture ? <Picture blob={newPicture} {...imageProps} /> : <ItemPicture {...props} />
}

/** As large as its box lets it be. */
const FITTED_DRAWING = 'max-h-full max-w-full drop-shadow-garment'

type DraftDrawingProps = Pick<DraftPictureProps, 'imageId' | 'newPictures'> & {
  /** The item whose drawing on the next screen this one grows into. */
  growsWith: string | undefined
}

export function DraftDrawing({ growsWith, ...props }: DraftDrawingProps) {
  return <DraftPicture {...props} data-grows={growsWith} className={FITTED_DRAWING} />
}

type ItemDrawingProps = { item: Item; className: string }

/**
 * Fits the drawing into a box of a fixed size, so nothing moves when it loads. The picture itself has no
 * empty space around it: it grows into the same drawing when the screen of its item opens.
 */
export function ItemDrawing({ item, className }: ItemDrawingProps) {
  return (
    <div className={`flex items-center justify-center ${className}`}>
      <ItemPicture imageId={item.drawingId} data-grows={item.id} className={FITTED_DRAWING} />
    </div>
  )
}
