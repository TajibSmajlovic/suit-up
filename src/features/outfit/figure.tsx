import { useQuery } from '@tanstack/react-query'
import { useId } from 'react'

import { imageQuery } from '@/data/items.ts'
import { FIGURE, type FigureLayer, type Hidden, type WornItem } from '@/domain/figure.ts'
import { isAccessorySlot } from '@/domain/item-types.ts'
import type { Item } from '@/domain/item.ts'
import { slotOf } from '@/domain/outfit.ts'

export type Focus = Readonly<{ item: Item; isOn: boolean }>

type FigureProps = {
  layers: readonly FigureLayer[]
  /** In px. */
  height: number
  focus: Focus | undefined
  /** It came while the outfit was on the screen. */
  isNew: (item: WornItem) => boolean
  onPress: (item: WornItem) => void
}

/** A figure in these clothes. The names of the pieces have to stand beside it, because it is only a picture. */
export function Figure({ layers, height, focus, isNew, onPress }: FigureProps) {
  const focused = layers.find(({ item }) => item.id === focus?.item.id)?.item

  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${FIGURE.width} ${FIGURE.height}`}
      className="-mx-2"
      style={{ height }}
    >
      <g className="aside" data-on={focused && focus?.isOn ? '' : undefined}>
        <g className="mannequin">
          <Mannequin />
        </g>
        {layers.map(({ item, hidden }) => (
          <g
            key={item.id}
            className={isAccessorySlot(slotOf(item)) ? 'reveal' : 'worn'}
            onClick={() => onPress(item)}
          >
            <g className={isNew(item) ? 'arrive' : undefined}>
              <Worn item={item} hidden={hidden} />
            </g>
          </g>
        ))}
      </g>
      {focused && (
        // Whole, also when a coat covers it.
        <g className={`pointer-events-none fade ${focus?.isOn ? '' : 'opacity-0'}`}>
          <Drawing item={focused} />
        </g>
      )}
    </svg>
  )
}

/** Nobody is dressed yet. The bow tie is the one on the Suit up key, which is what dresses the figure. */
export function BareFigure({ height, hasBowTie }: { height: number; hasBowTie: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${FIGURE.width} ${FIGURE.height}`}
      className="mx-auto mannequin"
      style={{ height }}
    >
      <Mannequin />
      {hasBowTie && (
        <g className="fill-brand drop-shadow-garment">
          <path d="M116 95 98 85.5Q95.5 96 98 106.5L116 98Z" />
          <path d="M124 95 142 85.5Q144.5 96 142 106.5L124 98Z" />
          <rect x="114.5" y="90.5" width="11" height="11" rx="3" className="fill-brand-shade" />
        </g>
      )}
    </svg>
  )
}

const isPair = (item: WornItem) => slotOf(item) === 'gloves'

/** Everything, for a path that says what to leave out of it. */
const ALL = `M0 0H${FIGURE.width}V${FIGURE.height}H0Z`

/** What stays of a piece under the others. The trousers begin at 268, and the arms are left and right of them. */
const VISIBLE: Record<Exclude<Hidden, 'none'>, string> = {
  tucked: `${ALL}M66 274H174V${FIGURE.height}H66Z`,
  sleeves: `M76 0H164V${FIGURE.height}H76Z`,
  covered: 'M80 0H160V274H80Z',
}

function Worn({ item, hidden }: FigureLayer) {
  const id = useId()
  const { opening } = item.figure
  const paths = [
    ...(opening ? [`${ALL}M${opening.map((corner) => corner.join(' ')).join('L')}Z`] : []),
    ...(hidden === 'none' ? [] : [VISIBLE[hidden]]),
  ]

  return paths.reduce(
    (drawing, path, index) => (
      <>
        <clipPath id={`${id}${index}`}>
          <path d={path} clipRule="evenodd" />
        </clipPath>
        <g clipPath={`url(#${id}${index})`}>{drawing}</g>
      </>
    ),
    <Drawing item={item} />,
  )
}

function Drawing({ item }: { item: WornItem }) {
  const { data: picture } = useQuery(imageQuery(item.drawingId))
  const { x, y, width, height } = item.figure
  if (!picture) return null
  if (!isPair(item)) return <Image blob={picture} x={x} y={y} width={width} height={height} />

  // One picture holds both gloves, and each hand gets its half.
  return [x, FIGURE.width - x - width].map((left, index) => (
    <svg
      key={left}
      x={left}
      y={y}
      width={width}
      height={height}
      viewBox={`${index * width} 0 ${width} ${height}`}
    >
      <Image blob={picture} width={2 * width} height={height} />
    </svg>
  ))
}

type ImageProps = { blob: Blob; x?: number; y?: number; width: number; height: number }

function Image({ blob, ...place }: ImageProps) {
  return <image ref={(image) => showBlob(image, blob)} {...place} />
}

function showBlob(image: SVGImageElement | null, blob: Blob) {
  if (!image) return undefined

  const url = URL.createObjectURL(blob)
  image.setAttribute('href', url)

  return () => URL.revokeObjectURL(url)
}

function Mannequin() {
  const id = useId()

  return (
    <>
      <linearGradient id={id}>
        <stop offset="0" stopColor="var(--mannequin-light)" />
        <stop offset="1" stopColor="var(--mannequin)" />
      </linearGradient>
      <ellipse cx="120" cy="581" rx="74" ry="7" className="fill-foreground opacity-12" />
      <path
        fill={`url(#${id})`}
        d="M97 48Q96 20 120 20Q144 20 143 48Q142 66 134 74L134 92L160 101Q172 106 176 124L198 276Q202 296 196 308Q188 312 184 298L160 176L156 232L158 290L152 420L146 552L166 572Q168 580 158 580L130 580L127 560L121 340L119 340L113 560L110 580L82 580Q72 580 74 572L94 552L88 420L82 290L84 232L80 176L56 298Q52 312 44 308Q38 296 42 276L64 124Q68 106 80 101L106 92L106 74Q98 66 97 48Z"
      />
      <path
        className="fill-mannequin-shade opacity-50"
        d="M106 75Q120 86 134 75L134 86Q120 94 106 86Z"
      />
    </>
  )
}
