import { useQuery } from '@tanstack/react-query'
import { useId } from 'react'

import { showBlob } from '@/components/picture.tsx'
import { imageQuery } from '@/data/items.ts'
import { FIGURE, orderIn, type FigureLayer, type Hidden, type WornItem } from '@/domain/figure.ts'
import { isAccessorySlot, type ItemType } from '@/domain/item-types.ts'
import type { FigurePlace, ImageId, Item } from '@/domain/item.ts'
import { slotOf } from '@/domain/outfit.ts'
import { copy } from '@/lib/copy.ts'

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
          <BowTie className="bow-tie" />
        </g>
        {layers.map(({ item, hidden }) => (
          <g
            key={item.id}
            className={isAccessorySlot(slotOf(item)) ? 'last-touch' : 'worn'}
            style={{ '--order': orderIn(layers, item) }}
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

export function BareFigure({ height, hasBowTie }: { height: number; hasBowTie: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${FIGURE.width} ${FIGURE.height}`}
      className="relative col-start-1 row-start-1 mx-auto"
      style={{ height }}
    >
      <Mannequin />
      {hasBowTie && <BowTie className="" />}
    </svg>
  )
}

/** The one on the Suit up key, which is what dresses the figure. */
function BowTie({ className }: { className: string }) {
  return (
    <g className={`fill-brand drop-shadow-garment ${className}`}>
      <path d="M116 95 98 85.5Q95.5 96 98 106.5L116 98Z" />
      <path d="M124 95 142 85.5Q144.5 96 142 106.5L124 98Z" />
      <rect x="114.5" y="90.5" width="11" height="11" rx="3" className="fill-brand-shade" />
    </g>
  )
}

type PlacedDrawing = { drawingId: ImageId; figure: FigurePlace; type?: ItemType | undefined }

/** The drawing alone, at the position an import would give it. */
export function Placement({ item, picture }: { item: PlacedDrawing; picture: Blob | undefined }) {
  return (
    <svg
      role="img"
      aria-label={copy.properties.figure}
      viewBox={`0 0 ${FIGURE.width} ${FIGURE.height}`}
      className="mx-auto h-40"
    >
      <Mannequin />
      <Worn item={item} hidden="none" picture={picture} />
    </svg>
  )
}

/** Everything, for a path that says what to leave out of it. */
const ALL = `M0 0H${FIGURE.width}V${FIGURE.height}H0Z`

/** What stays of a piece under the others. The trousers go from 268 to 551, and the arms are left and right of them. */
const VISIBLE: Record<Exclude<Hidden, 'none'>, string> = {
  tucked: `${ALL}M66 274H174V${FIGURE.height}H66Z`,
  // Between the sleeves and the body, down to the hem. A hood is wider than the neck and stays.
  sleeves: `M84 0H156V104H164V200L172 240L178 275V${FIGURE.height}H62V275L68 240L76 200V104H84Z`,
  // At the top, only the collar.
  covered: 'M94 0H146V108H160V274H80V108H94Z',
  shaft: `M0 551H${FIGURE.width}V${FIGURE.height}H0Z`,
  back: `${ALL}M106 72H134V94.5Q120 101.5 106 94.5Z`,
  cuffs: `M0 273L62 291H178L240 273V${FIGURE.height}H0Z`,
}

type WornProps = { item: PlacedDrawing; hidden: Hidden; picture?: Blob | undefined }

function Worn({ item, hidden, picture }: WornProps) {
  const id = useId()
  const paths = [
    ...(item.figure.opening ? [around(item.figure)] : []),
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
    <Drawing item={item} picture={picture} />,
  )
}

/** Everything but the opening. Where it begins at the edge of the drawing, it goes past it, or a thin line stays. */
function around({ y: top, opening = [] }: FigurePlace): string {
  const corners = opening.map(([x, y]) => `${x} ${y <= top ? top - 1 : y}`)

  return `${ALL}M${corners.join('L')}Z`
}

function Drawing({ item, picture: pending }: Pick<WornProps, 'item' | 'picture'>) {
  const { data: stored } = useQuery({ ...imageQuery(item.drawingId), enabled: !pending })
  const picture = pending ?? stored
  const { x, y, width, height } = item.figure
  if (!picture) return null
  if (item.type !== 'gloves')
    return <Image blob={picture} x={x} y={y} width={width} height={height} />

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

/** Every sleeve is wider than the arm, so the arm shows only where nothing covers it. */
const BODY =
  'M97 48Q96 20 120 20Q144 20 143 48Q143 67 135 74L134 75V80Q135 89 147 95.500L160 101Q173 106 177.5 124L186 180L200 276C203 284 204.500 293 203.500 301C202.500 308 199 312 195.500 311.500C192 311 190 306 189.500 300C187 302 184.500 300 184.500 296C184.500 291 187 288 187 283L170 172Q167 156 164 150Q162 162 160.500 176L156 232L158 290L152 420L146 552L166 572Q168 580 158 580L130 580L127 560L121 340L119 340L113 560L110 580L82 580Q72 580 74 572L94 552L88 420L82 290L84 232L79.500 176Q78 162 76 150Q73 156 70 172L53 283C53 288 55.500 291 55.500 296C55.500 300 53 302 50.500 300C50 306 48 311 44.500 311.500C41 312 37.500 308 36.500 301C35.500 293 37 284 40 276L54 180L62.500 124Q67 106 80 101L93 95.500Q105 89 106 80V75L105 74Q97 67 97 48Z'

/** The chin throws it. It fades out on the chest, so there is no edge that looks like a gap above a collar. */
const NECK_SHADE =
  'M105 74Q120 87 135 74L134 75V80Q135 89 147 95.500Q138 126 120 126Q102 126 93 95.500Q105 89 106 80V75Z'

function Mannequin() {
  const id = useId()

  return (
    <>
      <linearGradient id={`${id}body`}>
        <stop offset="0" stopColor="var(--mannequin-light)" />
        <stop offset="1" stopColor="var(--mannequin)" />
      </linearGradient>
      <linearGradient id={`${id}neck`} x2="0" y2="1">
        <stop offset="0" stopColor="var(--mannequin-shade)" stopOpacity="0.75" />
        <stop offset="0.45" stopColor="var(--mannequin-shade)" stopOpacity="0.4" />
        <stop offset="1" stopColor="var(--mannequin-shade)" stopOpacity="0" />
      </linearGradient>
      <ellipse cx="120" cy="581" rx="74" ry="7" className="fill-foreground opacity-12" />
      <path fill={`url(#${id}body)`} d={BODY} />
      <path fill={`url(#${id}neck)`} d={NECK_SHADE} />
    </>
  )
}
