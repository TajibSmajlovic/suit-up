import { useRef, type ReactNode } from 'react'

import boots from '@/assets/drawings/brown-boots.svg'
import jacket from '@/assets/drawings/gore-tex-jacket.svg'
import trousers from '@/assets/drawings/gray-trousers.svg'
import shirt from '@/assets/drawings/light-blue-shirt.svg'
import hat from '@/assets/drawings/wool-hat.svg'
import { FileInput } from '@/components/file-input.tsx'
import { AttentionIcon } from '@/components/icons.tsx'
import { Button } from '@/components/ui/button.tsx'
import { copy } from '@/lib/copy.ts'

/** Side by side they are as large as on a person. */
const OUTFIT = [
  { drawing: hat, className: 'h-9.5' },
  { drawing: shirt, className: 'h-20' },
  { drawing: jacket, className: 'h-23' },
  { drawing: trousers, className: 'h-29' },
  { drawing: boots, className: 'h-9' },
]

type PackageCardProps = {
  state: 'start' | 'reading' | 'unreadable' | 'nothing-new' | 'waiting'
  /** How many items of an earlier package still wait. */
  waitingCount: number
  /** Leads back to them. */
  reviewLink: ReactNode
  onChoose: (file: File) => void
}

export function PackageCard({ state, waitingCount, reviewLink, onChoose }: PackageCardProps) {
  const fileInput = useRef<HTMLInputElement>(null)
  const isWaiting = state === 'waiting'
  const { title, text, choose } = {
    start: copy.add.package,
    reading: copy.add.package,
    unreadable: copy.add.unreadable,
    'nothing-new': copy.add.nothingNew,
    waiting: { ...copy.add.waiting, text: copy.add.waiting.text(waitingCount) },
  }[state]

  return (
    <section aria-labelledby="package" className="-mx-2 mt-5 rounded-[28px] bg-card p-5">
      <div
        className={`flex h-29 items-end justify-center gap-2.5 ${state === 'unreadable' ? 'opacity-35 grayscale' : ''}`}
      >
        {OUTFIT.map(({ drawing, className }) => (
          <img key={drawing} src={drawing} alt="" className={`${className} drop-shadow-garment`} />
        ))}
      </div>
      <div aria-live="polite">
        <h2 id="package" className="mt-5 flex items-center gap-2 text-section">
          {state === 'unreadable' && (
            <span className="text-brand">
              <AttentionIcon />
            </span>
          )}
          {title}
        </h2>
        <p className="mt-1 text-pretty text-muted-foreground">{text}</p>
      </div>
      <div className="mt-4 flex flex-col gap-2">
        {isWaiting && reviewLink}
        <Button
          variant={isWaiting ? 'ghost' : 'primary'}
          disabled={state === 'reading'}
          onClick={() => fileInput.current?.click()}
        >
          {state === 'reading' ? copy.add.package.reading : choose}
        </Button>
      </div>
      <FileInput
        ref={fileInput}
        label={copy.add.package.choose}
        accept=".zip,application/zip"
        onPick={onChoose}
      />
    </section>
  )
}
