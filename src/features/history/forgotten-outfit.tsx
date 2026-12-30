import { Button } from '@/components/ui/button.tsx'
import type { PastOutfit } from '@/domain/worn.ts'
import { copy } from '@/lib/copy.ts'

import type { RenderDrawing } from './history-list.tsx'

type ForgottenOutfitProps = {
  outfit: PastOutfit
  drawing: RenderDrawing
  onAnswer: (wasWorn: boolean) => void
}

/** Asks about an outfit that was planned and never confirmed. Its dashed edge says that it is not in the history. */
export function ForgottenOutfit({ outfit, drawing, onAnswer }: ForgottenOutfitProps) {
  const { worn, pieces, accessories } = outfit
  const { day, night, yes, no } = copy.history.forgotten
  const question = worn.part === 'night' ? night : day

  return (
    <section
      aria-label={question}
      className="-mx-2 mt-5 rounded-3xl border border-dashed border-input px-4 pt-3 pb-4"
    >
      <h2 className="text-section">{question}</h2>
      <p className="text-muted-foreground">{copy.occasions[worn.occasion]}</p>
      <ul className="mt-2 grid grid-cols-5 gap-1.5">
        {[...pieces, ...accessories].map((item) => (
          <li key={item.id}>
            {drawing(item, 'h-20 w-full')}
            <span className="sr-only">{item.name}</span>
          </li>
        ))}
      </ul>
      <div className="mt-3 flex gap-2">
        <Button onClick={() => onAnswer(true)}>{yes}</Button>
        <Button variant="ghost" onClick={() => onAnswer(false)}>
          {no}
        </Button>
      </div>
    </section>
  )
}
