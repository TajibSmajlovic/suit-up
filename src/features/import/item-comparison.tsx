import type { ReactNode } from 'react'

import { BottomActions } from '@/components/screen.tsx'
import { Button } from '@/components/ui/button.tsx'
import type { ItemDraft } from '@/domain/item-draft.ts'
import { DESCRIBED_PROPERTIES, type DescribedProperty } from '@/domain/package.ts'
import type { ReviewStep } from '@/domain/review.ts'
import { copy } from '@/lib/copy.ts'
import { valueText } from '@/lib/value-text.ts'

type Detail = DescribedProperty | 'figure' | 'photoId'

type ItemComparisonProps = {
  step: Extract<ReviewStep, { kind: 'alike' | 'changed' }>
  packaged: ItemDraft
  /** The current wardrobe name, shown only when there is more than one. */
  place: string | undefined
  picture: (item: ItemDraft, property: 'drawingId' | 'photoId' | 'figure') => ReactNode
  onKeep: () => void
  onAccept: () => void
}

export function ItemComparison(props: ItemComparisonProps) {
  const { step, packaged, place, picture, onKeep, onAccept } = props
  const { current, differences } = step
  const isAlike = step.kind === 'alike'
  const isDifferent = (property: Detail) => differences.includes(property)
  const value = (item: ItemDraft, property: Detail) =>
    property === 'figure' || property === 'photoId'
      ? picture(item, property)
      : valueText(property, item)

  // Differences come first. Names are already under the pictures.
  const properties = [
    ...(['photoId', 'figure'] as const).filter(isDifferent),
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
      {!isAlike && (
        <p className="mt-0.5 text-pretty text-muted-foreground">{copy.comparison.changedText}</p>
      )}

      <div className="-mx-2 mt-4 grid grid-cols-2 gap-2">
        <Side title={copy.comparison.yours} name={current.name} note={place}>
          {picture(current, 'drawingId')}
        </Side>
        <Side title={copy.comparison.packaged} name={packaged.name}>
          {picture(packaged, 'drawingId')}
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
              <Value isDifferent={isDifferent(property)}>{value(current, property)}</Value>
              <th scope="row" className="px-1 py-1.5 font-normal text-muted-foreground">
                {copy.properties[property]}
              </th>
              <Value isDifferent={isDifferent(property)}>{value(packaged, property)}</Value>
            </tr>
          ))}
        </tbody>
      </table>

      <BottomActions stacked>
        <Button className="w-full" onClick={onKeep}>
          {isAlike ? copy.comparison.isSame : copy.comparison.keep}
        </Button>
        <Button variant="secondary" className="w-full" onClick={onAccept}>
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

type ValueProps = { isDifferent: boolean; children: ReactNode }

function Value({ isDifferent, children }: ValueProps) {
  return (
    <td className={`px-1 py-1.5 wrap-anywhere ${isDifferent ? 'text-base font-bold' : ''}`}>
      {children ?? copy.comparison.none}
    </td>
  )
}
