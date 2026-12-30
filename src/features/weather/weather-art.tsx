import { useId, type ReactNode } from 'react'

import type { Outlook } from '@/domain/forecast.ts'

type Kind = Outlook['sky'] | NonNullable<Outlook['wet']>['kind']

/** The weather as a small drawing with a soft shadow, as the clothes are. The words beside it say the same. */
export function WeatherArt({ sky, wet }: Pick<Outlook, 'sky' | 'wet'>) {
  const id = useId()

  return (
    <svg aria-hidden="true" viewBox="0 0 56 56" className="size-14 shrink-0 drop-shadow-garment">
      <linearGradient id={`${id}cloud`} x2="0" y2="1">
        <stop stopColor="var(--cloud)" />
        <stop offset="1" stopColor="var(--cloud-shade)" />
      </linearGradient>
      <radialGradient id={`${id}sun`} cx="0.35" cy="0.3" r="0.8">
        <stop stopColor="var(--sun-light)" />
        <stop offset="1" stopColor="var(--sun)" />
      </radialGradient>
      <g fill={`url(#${id}cloud)`}>{DRAWINGS[wet?.kind ?? sky](`url(#${id}sun)`)}</g>
    </svg>
  )
}

const DRAWINGS: Record<Kind, (sun: string) => ReactNode> = {
  sunny: (sun) => <Sun x={28} y={28} radius={13} fill={sun} />,
  'clear-night': (sun) => (
    <path fill={sun} d="M34 8A20 20 0 1 0 48 35A17 17 0 0 1 34 8Z" transform="translate(-3 0)" />
  ),
  'partly-cloudy': (sun) => (
    <>
      <Sun x={36} y={20} radius={10} fill={sun} />
      <Cloud y={6} />
    </>
  ),
  cloudy: () => <Cloud y={3} />,
  rain: () => (
    <>
      <Cloud y={-3} />
      <Drop x={17} y={43} />
      <Drop x={29} y={45} />
      <Drop x={41} y={43} />
    </>
  ),
  snow: () => (
    <>
      <Cloud y={-3} />
      <Flake x={16} y={45} />
      <Flake x={28} y={50} />
      <Flake x={40} y={45} />
    </>
  ),
  'rain-and-snow': () => (
    <>
      <Cloud y={-3} />
      <Drop x={17} y={43} />
      <Flake x={28} y={50} />
      <Drop x={41} y={43} />
    </>
  ),
}

const RAYS = [0, 45, 90, 135, 180, 225, 270, 315]

type SunProps = { x: number; y: number; radius: number; fill: string }

function Sun({ x, y, radius, fill }: SunProps) {
  return (
    <>
      <circle cx={x} cy={y} r={radius} fill={fill} />
      {RAYS.map((turn) => (
        <path
          key={turn}
          d={`M${x} ${y - radius - 4}v-4`}
          transform={`rotate(${turn} ${x} ${y})`}
          stroke="var(--sun)"
          strokeWidth="3"
          strokeLinecap="round"
        />
      ))}
    </>
  )
}

const Cloud = ({ y }: { y: number }) => (
  <path
    transform={`translate(0 ${y})`}
    d="M15 40a10 10 0 0 1-.6-19.98A14 14 0 0 1 41.4 18.6 10.8 10.8 0 0 1 42 40Z"
  />
)

const Drop = ({ x, y }: { x: number; y: number }) => (
  <path d={`M${x} ${y}l-3 7`} stroke="var(--rain)" strokeWidth="3" strokeLinecap="round" />
)

const Flake = ({ x, y }: { x: number; y: number }) => (
  <circle cx={x} cy={y} r="2.6" fill="var(--cloud)" stroke="var(--snow-edge)" />
)
