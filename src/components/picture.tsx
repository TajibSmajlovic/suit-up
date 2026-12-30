import type { ComponentProps } from 'react'

type PictureProps = Omit<ComponentProps<'img'>, 'src' | 'ref'> & { blob: Blob }

/** Most pictures already have the item name next to them. */
export function Picture({ blob, alt = '', ...props }: PictureProps) {
  return <img alt={alt} decoding="async" ref={(image) => showBlob(image, blob)} {...props} />
}

export function showBlob(image: HTMLImageElement | SVGImageElement | null, blob: Blob) {
  if (!image) return undefined

  const url = URL.createObjectURL(blob)
  image.setAttribute(image instanceof SVGImageElement ? 'href' : 'src', url)

  return () => URL.revokeObjectURL(url)
}
