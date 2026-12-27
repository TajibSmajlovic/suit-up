import { useRef, useState, type ReactNode, type RefObject } from 'react'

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

  async function read(file: File | undefined) {
    if (!file) return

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
        <PictureInput ref={camera} source="camera" onChange={read} />
        <PictureInput ref={gallery} source="gallery" onChange={read} />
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

type PictureInputProps = {
  ref: RefObject<HTMLInputElement | null>
  source: 'camera' | 'gallery'
  onChange: (file: File | undefined) => Promise<void>
}

/** The picture picker of Android offers no camera, so each of the two has an input of its own. */
function PictureInput({ ref, source, onChange }: PictureInputProps) {
  return (
    <input
      ref={ref}
      type="file"
      accept="image/*"
      capture={source === 'camera' ? 'environment' : undefined}
      aria-label={source === 'camera' ? copy.picture.take : copy.picture.choose}
      hidden
      onChange={(event) => {
        void onChange(event.target.files?.[0])
        // Choosing the same file again has to count as a change.
        event.target.value = ''
      }}
    />
  )
}
