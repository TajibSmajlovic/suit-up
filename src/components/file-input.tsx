import type { RefObject } from 'react'

type FileInputProps = {
  /** Its button calls `click()` on this. */
  ref: RefObject<HTMLInputElement | null>
  label: string
  accept: string
  capture?: 'environment' | undefined
  onPick: (file: File) => void
}

/** Opens the phone's own picker. The input has no look of its own, so a button stands for it. */
export function FileInput({ onPick, label, ...props }: FileInputProps) {
  return (
    <input
      type="file"
      aria-label={label}
      hidden
      onChange={(event) => {
        const file = event.target.files?.[0]
        // Choosing the same file again has to count as a change.
        event.target.value = ''
        if (file) onPick(file)
      }}
      {...props}
    />
  )
}
