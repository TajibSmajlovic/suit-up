import { TAB, TAB_NAME, TABS } from '@/components/ui/tab.ts'
import { OCCASIONS, type Occasion } from '@/domain/item.ts'
import { copy } from '@/lib/copy.ts'

type OccasionChoiceProps = { chosen: Occasion; onChoose: (occasion: Occasion) => void }

export function OccasionChoice({ chosen, onChoose }: OccasionChoiceProps) {
  return (
    <fieldset aria-label={copy.filters.occasion} className={TABS}>
      {OCCASIONS.map((occasion) => (
        <button
          key={occasion}
          type="button"
          aria-pressed={occasion === chosen}
          onClick={() => onChoose(occasion)}
          className={TAB}
        >
          <span className={TAB_NAME}>{copy.occasions[occasion]}</span>
        </button>
      ))}
    </fieldset>
  )
}
