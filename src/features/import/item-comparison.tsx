import type { ReactNode } from 'react'

import { BottomActions } from '@/components/screen.tsx'
import { Button } from '@/components/ui/button.tsx'
import type { ItemDraft } from '@/domain/item-draft.ts'
import { DESCRIBED_PROPERTIES, type DescribedProperty } from '@/domain/package.ts'
import type { ReviewStep } from '@/domain/review.ts'
import { copy } from '@/lib/copy.ts'
import { valueText } from '@/lib/value-text.ts'

type ItemComparisonProps = {
  step: Extract<ReviewStep, { kind: 'alike' | 'changed' }>
  packaged: ItemDraft
  /** Where the owner's own one is, when there are several wardrobes. */
  place: string | undefined
  pictures: { yours: ReactNode; packaged: ReactNode }
  onKeep: () => void
  onAccept: () => void
}

/** The item from the package beside the one it may be. */
export function ItemComparison(props: ItemComparisonProps) {
  const { step, packaged, place, pictures, onKeep, onAccept } = props
  const { current, differences } = step
  const isAlike = step.kind === 'alike'
  const isDifferent = (property: DescribedProperty | 'figure') => differences.includes(property)
  // What decides comes first. The names stand under the pictures.
  const properties = [
    ...(['figure'] as const).filter(isDifferent),
    ...DESCRIBED_PROPERTIES.filter(isDifferent),
    ...DESCRIBED_PROPERTIES.filter(
      (property) => isAlike && !isDifferent(property) && valueText(property, current),
    ),
  ].filter((property) => property !== 'name')

  return (
    <>
      <h1 className="text-title wrap-anywhere">
        {isAlike ? copy.comparison.alikeTitle : current.name}
      </h1>
      <p className="mt-0.5 text-pretty text-muted-foreground">
        {isAlike ? copy.comparison.alikeText : copy.comparison.changedText}
      </p>

      <div className="-mx-2 mt-4 grid grid-cols-2 gap-2">
        <Side title={copy.comparison.yours} name={current.name} note={place}>
          {pictures.yours}
        </Side>
        <Side title={copy.comparison.packaged} name={packaged.name}>
          {pictures.packaged}
        </Side>
      </div>

      <table className="mt-3 w-full table-fixed text-center text-sm">
        <thead className="sr-only">
          <tr>
            <th scope="col">{copy.comparison.yours}</th>
            <th scope="col">{copy.comparison.property}</th>
            <th scope="col">{copy.comparison.packaged}</th>
          </tr>
        </thead>
        <tbody>
          {properties.map((property) => (
            <tr key={property}>
              <Value isDifferent={isDifferent(property)}>{valueText(property, current)}</Value>
              <th scope="row" className="px-1 py-1.5 font-normal text-muted-foreground">
                {copy.properties[property]}
              </th>
              <Value isDifferent={isDifferent(property)}>
                {valueText(property, packaged) ?? valueText(property, current)}
              </Value>
            </tr>
          ))}
        </tbody>
      </table>

      <BottomActions>
        <Button className="h-14 w-full" onClick={onKeep}>
          {isAlike ? copy.comparison.isSame : copy.comparison.keep}
        </Button>
        <Button variant="secondary" className="h-14 w-full" onClick={onAccept}>
          {isAlike ? copy.comparison.isAnother : copy.comparison.take}
        </Button>
      </BottomActions>
    </>
  )
}

type SideProps = {
  title: string
  name: string | undefined
  note?: string | undefined
  children: ReactNode
}

function Side({ title, name, note, children }: SideProps) {
  return (
    <section className="flex flex-col items-center rounded-3xl bg-card p-3 text-center text-sm">
      <h2 className="text-muted-foreground">{title}</h2>
      <div className="my-2 flex h-32 w-full items-center justify-center">{children}</div>
      <p className="font-semibold wrap-anywhere">{name}</p>
      {note && <p className="text-muted-foreground">{note}</p>}
    </section>
  )
}

type ValueProps = { isDifferent: boolean; children: string | undefined }

function Value({ isDifferent, children }: ValueProps) {
  return (
    <td className={`px-1 py-1.5 wrap-anywhere ${isDifferent ? 'text-base font-bold' : ''}`}>
      {children ?? copy.comparison.none}
    </td>
  )
}
