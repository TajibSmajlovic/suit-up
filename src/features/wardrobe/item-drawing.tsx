import { useQuery } from '@tanstack/react-query'
import { cn } from 'cn'

import { imageQuery } from '@/data/wardrobe.ts'
import type { ImageId } from '@/domain/item.ts'

type ItemDrawingProps = { imageId: ImageId; className?: string }

/** The item's name is always next to its drawing, so the drawing has no text of its own. */
export function ItemDrawing({ imageId, className }: ItemDrawingProps) {
  const { data: drawing } = useQuery(imageQuery(imageId))

  if (!drawing) return <div className={className} />

  return (
    <img
      alt=""
      ref={(image) => showBlob(image, drawing)}
      className={cn('drop-shadow-garment object-contain', className)}
    />
  )
}

function showBlob(image: HTMLImageElement | null, blob: Blob) {
  if (!image) return undefined

  const url = URL.createObjectURL(blob)
  image.src = url

  return () => URL.revokeObjectURL(url)
}
