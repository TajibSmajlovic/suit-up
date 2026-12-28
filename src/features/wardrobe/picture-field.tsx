import { useRef, useState, type ReactNode } from 'react'

import { FileInput } from '@/components/file-input.tsx'
import { CameraIcon } from '@/components/icons.tsx'
import { Button } from '@/components/ui/button.tsx'
import { Sheet } from '@/components/ui/sheet.tsx'
import { shrinkPicture } from '@/data/picture-file.ts'
import { copy } from '@/lib/copy.ts'

type PictureFieldProps = {
  title: string
  text: string
  /** The picture chosen so far. */
  children: ReactNode
  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
  onPick: (picture: Blob) => void
  onRemove?: (() => void) | undefined
}

export function PictureField(props: PictureFieldProps) {
  const { title, text, children, isOpen, onOpenChange, onPick, onRemove } = props
  const camera = useRef<HTMLInputElement>(null)
  const gallery = useRef<HTMLInputElement>(null)
  const [state, setState] = useState<'waiting' | 'reading' | 'unreadable'>('waiting')

  function changeOpen(open: boolean) {
    setState('waiting')
    onOpenChange(open)
  }

  async function read(file: File) {
    setState('reading')
    const picture = await shrinkPicture(file)
    if (picture) {
      onPick(picture)
      changeOpen(false)
    } else {
      setState('unreadable')
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => changeOpen(true)}
        className="flex w-28 press flex-col items-center gap-1.5 text-sm font-medium"
      >
        <span className="flex h-32 w-full items-center justify-center">
          {children ?? <NoPicture />}
        </span>
        {title}
      </button>

      <Sheet title={title} text={text} isOpen={isOpen} onOpenChange={changeOpen}>
        {/* The picture picker of Android offers no camera, so each of the two has an input of its own. */}
        <FileInput
          ref={camera}
          label={copy.picture.take}
          accept="image/*"
          capture="environment"
          onPick={(file) => void read(file)}
        />
        <FileInput
          ref={gallery}
          label={copy.picture.choose}
          accept="image/*"
          onPick={(file) => void read(file)}
        />
        <div className="flex flex-col gap-3">
          <Button disabled={state === 'reading'} onClick={() => camera.current?.click()}>
            {copy.picture.take}
          </Button>
          <Button
            variant="secondary"
            disabled={state === 'reading'}
            onClick={() => gallery.current?.click()}
          >
            {copy.picture.choose}
          </Button>
          {onRemove && (
            <Button variant="ghost" onClick={onRemove}>
              {copy.picture.remove}
            </Button>
          )}
        </div>
        {state === 'unreadable' && (
          <p role="alert" className="mt-4 text-center text-pretty">
            {copy.picture.unreadable}
          </p>
        )}
      </Sheet>
    </>
  )
}

function NoPicture() {
  return (
    <span className="grid size-full place-items-center rounded-2xl border-2 border-dashed border-input">
      <CameraIcon />
    </span>
  )
}
