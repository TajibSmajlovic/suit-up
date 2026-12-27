import { FORMALITIES, type Item } from '@/domain/item.ts'
import { copy } from '@/lib/copy.ts'

type Formality = Item['formality']

type FormalityListProps = {
  chosen: Formality | undefined
  onPress: (formality: Formality) => void
}

export function FormalityList({ chosen, onPress }: FormalityListProps) {
  return (
    <ul className="flex flex-col gap-2">
      {FORMALITIES.map((level) => (
        <li key={level}>
          <button
            type="button"
            aria-pressed={level === chosen}
            onClick={() => onPress(level)}
            className="group flex w-full press items-center gap-3.5 py-1.5 text-left"
          >
            <span className="grid size-9 shrink-0 place-items-center rounded-full border-2 border-input font-bold group-aria-pressed:border-primary group-aria-pressed:bg-primary group-aria-pressed:text-primary-foreground">
              {level}
            </span>
            <span>
              <span className="block font-semibold">{copy.formalities[level].name}</span>
              <span className="block text-muted-foreground">
                {copy.formalities[level].examples}
              </span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}
