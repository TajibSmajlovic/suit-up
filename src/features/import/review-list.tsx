import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'

import { CheckIcon } from '@/components/icons.tsx'
import { Button } from '@/components/ui/button.tsx'
import type { ItemDraft } from '@/domain/item-draft.ts'
import type { ItemId } from '@/domain/item.ts'
import type { DescribedProperty } from '@/domain/package.ts'
import type { ReviewStep } from '@/domain/review.ts'
import { copy, joinFacts } from '@/lib/copy.ts'
import { valueText } from '@/lib/value-text.ts'

type ReviewEntry = {
  draft: ItemDraft
  step: ReviewStep
  picture: ReactNode
  /** What stands out about where the item goes, such as another wardrobe than the rest. */
  note: string | undefined
}

type ReviewListProps = {
  entries: readonly ReviewEntry[]
  onConfirm: (id: ItemId) => void
  /** Takes everything that is different in the package. */
  onTakeAll: () => void
}

/** What needs an answer first. The headings appear only when there is something to tell apart. */
export function ReviewList({ entries, onConfirm, onTakeAll }: ReviewListProps) {
  const alike = entries.filter(({ step }) => step.kind === 'alike')
  const changed = entries.filter(({ step }) => step.kind === 'changed')
  const others = entries.filter(({ step }) => step.kind === 'ready' || step.kind === 'incomplete')
  const groups = [
    { title: copy.review.alike, entries: alike },
    { title: copy.review.changed, entries: changed },
    { title: copy.review.others, entries: others },
  ].filter((group) => group.entries.length > 0)

  return groups.map((group) => (
    <section key={group.title} aria-label={group.title} className="mt-5">
      {others.length < entries.length && <h2 className="mb-1.5 text-section">{group.title}</h2>}
      {group.entries === changed && (
        <Button variant="secondary" className="mb-2.5 w-full" onClick={onTakeAll}>
          {copy.review.takeAll}
        </Button>
      )}
      <ul className="-mx-3 flex flex-col gap-1">
        {group.entries.map((entry) => (
          <Row key={entry.draft.id} {...entry} onConfirm={onConfirm} />
        ))}
      </ul>
    </section>
  ))
}

type RowProps = ReviewEntry & Pick<ReviewListProps, 'onConfirm'>

function Row({ draft, step, picture, note, onConfirm }: RowProps) {
  const { text, action } = describeStep(draft, step)
  const isUnsure = step.kind === 'ready' && step.unsure.length > 0
  const needsAnswer = isUnsure || step.kind !== 'ready'

  return (
    <li className={`flex items-center rounded-2xl ${needsAnswer ? 'bg-card' : ''}`}>
      <Link
        to="/add/review/$itemId"
        params={{ itemId: draft.id }}
        className="flex min-h-17 min-w-0 flex-1 press items-center gap-3.5 px-3 py-1.5"
      >
        <span className="flex h-14 w-12 shrink-0 items-center justify-center">
          {picture ?? <NoDrawing />}
        </span>
        <span className="min-w-0 flex-1 text-sm">
          <span className="block text-base font-semibold wrap-anywhere">{draft.name}</span>
          <span
            className={`block text-pretty ${needsAnswer ? 'font-semibold text-brand' : 'text-muted-foreground'}`}
          >
            {text}
          </span>
          {note && <span className="block text-muted-foreground">{note}</span>}
        </span>
        {action && <span className="shrink-0 font-semibold">{action}</span>}
      </Link>
      {isUnsure && (
        <button
          type="button"
          aria-label={copy.review.confirmItem(draft.name ?? '')}
          onClick={() => onConfirm(draft.id)}
          className="mr-1.5 grid size-14 shrink-0 press place-items-center"
        >
          <span className="grid size-10 place-items-center rounded-full border-2 border-foreground">
            <CheckIcon />
          </span>
        </button>
      )}
    </li>
  )
}

function NoDrawing() {
  return <span className="h-full w-11 rounded-xl border-2 border-dashed border-input" />
}

function describeStep(draft: ItemDraft, step: ReviewStep): { text: string; action?: string } {
  if (step.kind === 'alike') {
    return { text: copy.review.looksLike(step.current.name), action: copy.review.compare }
  }
  if (step.kind === 'changed') {
    const names = step.differences.map((property) => copy.properties[property])

    return { text: copy.review.differs(names), action: copy.review.compare }
  }
  if (step.kind === 'incomplete') {
    const { missing } = step
    const text =
      missing === 'drawingId'
        ? copy.review.noDrawing
        : copy.review.missing(copy.properties[missing])

    return { text, action: copy.review.complete }
  }
  if (step.unsure.length > 0) {
    return { text: step.unsure.map((property) => guess(property, draft)).join(' ') }
  }

  const facts = (['type', 'material', 'warmth'] as const).map((name) => factAbout(name, draft))

  return { text: joinFacts(facts) }
}

/** What the AI wrote, as a question. Without a value the app can read, the question is about the property. */
const guess = (property: DescribedProperty, draft: ItemDraft) =>
  copy.review.guess(factAbout(property, draft) ?? copy.properties[property])

/** "Light" or "Yes" alone says little between other words. */
function factAbout(property: DescribedProperty, draft: ItemDraft): string | undefined {
  if (property === 'hasGraphic' && draft.hasGraphic !== undefined) {
    return draft.hasGraphic ? copy.properties.hasGraphic : copy.review.noGraphic
  }
  const text = valueText(property, draft)
  if (text && property === 'fitsOverBlazer') return copy.item.overBlazer(text)

  return text && property === 'warmth' ? copy.item.warmth(text) : text
}
