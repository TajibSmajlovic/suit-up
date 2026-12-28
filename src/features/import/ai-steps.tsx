import { useRef, useState, type ReactNode } from 'react'

import styleSample from '@/assets/style-sample.png'
import { FileInput } from '@/components/file-input.tsx'
import { CheckIcon } from '@/components/icons.tsx'
import { Picture } from '@/components/picture.tsx'
import { BottomActions } from '@/components/screen.tsx'
import { Button, buttonVariants } from '@/components/ui/button.tsx'
import { shrinkPicture } from '@/data/picture-file.ts'
import { AI_PROMPT } from '@/domain/ai-prompt.ts'
import { parseAnswer, type Description } from '@/domain/package.ts'
import { copy } from '@/lib/copy.ts'

type AiStepsProps = { onReady: (drawing: Blob, description: Description) => void }

/** Takes the prompt to any AI, and brings back what it made. */
export function AiSteps({ onReady }: AiStepsProps) {
  const [isCopied, setIsCopied] = useState(false)
  const [drawing, setDrawing] = useState<Blob>()
  const [description, setDescription] = useState<Description>()

  return (
    <>
      <ol className="mt-6 flex flex-col gap-7">
        <Step number={1} title={copy.ai.copy.title} isDone={isCopied}>
          <output className="block">{isCopied ? copy.ai.copy.copied : copy.ai.copy.text}</output>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              variant="secondary"
              className="px-5"
              onClick={async () => {
                await navigator.clipboard.writeText(AI_PROMPT)
                setIsCopied(true)
              }}
            >
              {copy.ai.copy.title}
            </Button>
            <a
              href={styleSample}
              download="suitup-style-sample.png"
              className={buttonVariants({ variant: 'ghost', className: 'px-4' })}
            >
              {copy.ai.sample}
            </a>
          </div>
        </Step>
        <Step number={2} title={copy.ai.draw.title} isDone={drawing !== undefined}>
          <DrawingStep drawing={drawing} onPick={setDrawing} />
        </Step>
        <Step number={3} title={copy.ai.paste.title} isDone={description !== undefined}>
          <PasteStep isPasted={description !== undefined} onPaste={setDescription} />
        </Step>
      </ol>
      {drawing && description && (
        <BottomActions>
          <Button className="h-14 w-full" onClick={() => onReady(drawing, description)}>
            {copy.ai.check}
          </Button>
        </BottomActions>
      )}
    </>
  )
}

type StepProps = { number: number; title: string; isDone: boolean; children: ReactNode }

function Step({ number, title, isDone, children }: StepProps) {
  return (
    <li className="flex gap-3.5">
      <span
        aria-hidden="true"
        className={`grid size-9 shrink-0 place-items-center rounded-full font-semibold ${isDone ? 'bg-primary text-primary-foreground' : 'bg-card'}`}
      >
        {isDone ? <CheckIcon /> : number}
      </span>
      <div className="min-w-0 flex-1 pt-1 text-pretty text-muted-foreground">
        <h2 className="text-section text-foreground">{title}</h2>
        {children}
      </div>
    </li>
  )
}

type DrawingStepProps = { drawing: Blob | undefined; onPick: (drawing: Blob) => void }

function DrawingStep({ drawing, onPick }: DrawingStepProps) {
  const input = useRef<HTMLInputElement>(null)
  const [isUnreadable, setIsUnreadable] = useState(false)

  async function read(file: File) {
    const picture = await shrinkPicture(file)
    setIsUnreadable(!picture)
    if (picture) onPick(picture)
  }

  return (
    <>
      <output className="block">
        {isUnreadable ? copy.picture.unreadable : copy.ai.draw.text}
      </output>
      {drawing && <Picture blob={drawing} className="mt-3 h-32 rounded-xl" />}
      <Button variant="secondary" className="mt-3 px-5" onClick={() => input.current?.click()}>
        {copy.ai.draw.title}
      </Button>
      <FileInput
        ref={input}
        label={copy.ai.draw.title}
        accept="image/*"
        onPick={(file) => void read(file)}
      />
    </>
  )
}

type PasteStepProps = { isPasted: boolean; onPaste: (description: Description) => void }

function PasteStep({ isPasted, onPaste }: PasteStepProps) {
  /** The phone asks before an app may read what was copied. Without that, the text is pasted by hand. */
  const [isByHand, setIsByHand] = useState(false)
  const [isWrong, setIsWrong] = useState(false)

  function read(text: string) {
    const description = parseAnswer(text)
    setIsWrong(!description)
    if (description) onPaste(description)
  }

  async function paste() {
    try {
      read(await navigator.clipboard.readText())
    } catch {
      setIsByHand(true)
    }
  }

  function message() {
    if (isWrong) return copy.ai.paste.wrong

    return isPasted ? copy.ai.paste.pasted : copy.ai.paste.text
  }

  return (
    <>
      <output className="block">{message()}</output>
      {isByHand ? (
        <textarea
          aria-label={copy.ai.paste.byHand}
          placeholder={copy.ai.paste.byHand}
          rows={4}
          onChange={(event) => read(event.target.value)}
          className="mt-3 w-full rounded-2xl border border-input bg-card p-3 text-base text-foreground"
        />
      ) : (
        <Button variant="secondary" className="mt-3 px-5" onClick={paste}>
          {isPasted || isWrong ? copy.ai.paste.again : copy.ai.paste.title}
        </Button>
      )}
    </>
  )
}
