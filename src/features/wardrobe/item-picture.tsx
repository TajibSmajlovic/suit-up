import { useQuery } from '@tanstack/react-query'
import type { ComponentProps } from 'react'

import { CameraIcon } from '@/components/icons.tsx'
import { Picture } from '@/components/picture.tsx'
import { imageQuery, smallImageQuery, type Pictures } from '@/data/items.ts'
import type { ImageId, Item } from '@/domain/item.ts'

type ItemPictureProps = Omit<ComponentProps<typeof Picture>, 'blob'> & { imageId: ImageId }

export function ItemPicture({ imageId, ...props }: ItemPictureProps) {
  const { data: picture } = useQuery(imageQuery(imageId))
  if (picture === null) return <NoPicture />

  return picture && <Picture blob={picture} {...props} />
}

/** An empty place for a picture that is still missing, or that is lost. */
export function NoPicture() {
  return (
    <span className="grid size-full place-items-center rounded-2xl border-2 border-dashed border-input">
      <CameraIcon />
    </span>
  )
}

/** A small copy that is there at once, also when many of them move. */
export function SmallItemDrawing({ item, className }: ItemDrawingProps) {
  const { data: picture } = useQuery(smallImageQuery(item.drawingId))

  return (
    <div className={`flex items-center justify-center ${className}`}>
      {picture === null ? (
        <NoPicture />
      ) : (
        picture && (
          <img
            alt=""
            src={picture.src}
            decoding="sync"
            data-grows={item.id}
            className="size-full object-contain drop-shadow-garment"
          />
        )
      )}
    </div>
  )
}

type DraftPictureProps = ItemPictureProps & { newPictures: Pictures }

/** The picture of an item that is not saved yet, so the picture may not be stored either. */
export function DraftPicture({ newPictures, ...props }: DraftPictureProps) {
  const { imageId, ...imageProps } = props
  const newPicture = newPictures.get(imageId)

  return newPicture ? <Picture blob={newPicture} {...imageProps} /> : <ItemPicture {...props} />
}

type ItemPhotoProps = { photoId: ImageId; className: string }

/** How the item looks in reality, in the same box as its drawing. */
export function ItemPhoto({ photoId, className }: ItemPhotoProps) {
  return (
    <div className={`flex items-center justify-center ${className}`}>
      <ItemPicture imageId={photoId} className="max-h-full max-w-full rounded-3xl" />
    </div>
  )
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
