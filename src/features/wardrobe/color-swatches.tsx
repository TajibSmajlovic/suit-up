import { CheckIcon } from '@/components/icons.tsx'
import type { Color } from '@/domain/item.ts'
import { copy } from '@/lib/copy.ts'

/** A white check mark would disappear on these. */
const LIGHT_COLORS: ReadonlySet<Color> = new Set([
  'white',
  'light-blue',
  'beige',
  'yellow',
  'gray',
  'light-green',
  'pink',
])

type ColorSwatchesProps = {
  colors: readonly Color[]
  chosen: readonly Color[]
  onPress: (color: Color) => void
}

export function ColorSwatches({ colors, chosen, onPress }: ColorSwatchesProps) {
  return (
    <ul className="-mx-2 grid grid-cols-5 gap-y-3">
      {colors.map((color) => (
        <li key={color}>
          <button
            type="button"
            aria-pressed={chosen.includes(color)}
            onClick={() => onPress(color)}
            className="group flex w-full press flex-col items-center gap-1 text-center text-sm font-medium aria-pressed:font-bold"
          >
            <span className="size-[54px] rounded-full border-[2.5px] border-transparent p-[3px] group-aria-pressed:border-foreground">
              <span
                style={{ backgroundColor: `var(--garment-${color})` }}
                className={`grid size-full place-items-center rounded-full border-[1.5px] ${color === 'white' ? 'border-input' : 'border-transparent'} ${LIGHT_COLORS.has(color) ? 'text-foreground' : 'text-primary-foreground'}`}
              >
                {chosen.includes(color) && <CheckIcon />}
              </span>
            </span>
            {copy.colors[color]}
          </button>
        </li>
      ))}
    </ul>
  )
}
