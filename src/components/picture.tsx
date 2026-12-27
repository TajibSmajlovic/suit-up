import type { ComponentProps } from 'react'

type PictureProps = Omit<ComponentProps<'img'>, 'src' | 'alt' | 'ref'> & { blob: Blob }

/** A stored picture. The name of what it shows is always next to it, so it has no text of its own. */
export function Picture({ blob, ...props }: PictureProps) {
  return <img alt="" decoding="async" ref={(image) => showBlob(image, blob)} {...props} />
}

function showBlob(image: HTMLImageElement | null, blob: Blob) {
  if (!image) return undefined

  const url = URL.createObjectURL(blob)
  image.src = url

  return () => URL.revokeObjectURL(url)
}
