import type { ReactNode } from 'react'

/** The icons are decorative, so the control around one carries the label. */
function Icon({ children, size = 24 }: { children: ReactNode; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0"
    >
      {children}
    </svg>
  )
}

export const TodayIcon = () => (
  <Icon>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4" />
  </Icon>
)

export const WardrobeIcon = () => (
  <Icon>
    <rect x="4.5" y="3" width="15" height="16" rx="1.5" />
    <path d="M12 3v16M9.5 10v2M14.5 10v2M7 19v2M17 19v2" />
  </Icon>
)

export const AddIcon = () => (
  <Icon>
    <path d="M12 5v14M5 12h14" />
  </Icon>
)

export const HistoryIcon = () => (
  <Icon>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7.5V12l3 2" />
  </Icon>
)

export const SlidersIcon = () => (
  <Icon>
    <path d="M4 7h9M19 7h1M4 17h1M11 17h9" />
    <circle cx="16" cy="7" r="2.6" />
    <circle cx="8" cy="17" r="2.6" />
  </Icon>
)

export const SettingsIcon = () => (
  <Icon>
    <path d="M9.7 5.5 10.1 2.8h3.8l.4 2.7 2.2 1.3 2.5-1L20.9 9l-2.1 1.7v2.6l2.1 1.7-1.9 3.2-2.5-1-2.2 1.3-.4 2.7h-3.8l-.4-2.7-2.2-1.3-2.5 1L3.1 15l2.1-1.7v-2.6L3.1 9 5 5.8l2.5 1z" />
    <circle cx="12" cy="12" r="2.8" />
  </Icon>
)

export const BackIcon = () => (
  <Icon>
    <path d="M15 5l-7 7 7 7" />
  </Icon>
)

export const ForwardIcon = () => (
  <Icon>
    <path d="M9 5l7 7-7 7" />
  </Icon>
)

export const ArrowLeftIcon = () => (
  <Icon>
    <path d="M20 12H4m7-7-7 7 7 7" />
  </Icon>
)

export const PreviousIcon = () => (
  <Icon>
    <path d="M8.5 5 4 9.5 8.5 14M4 9.5h10.5a5 5 0 0 1 0 10H9.5" />
  </Icon>
)

export const OpenBelowIcon = () => (
  <Icon>
    <path d="M6 9.5l6 6 6-6" />
  </Icon>
)

export const CloseIcon = () => (
  <Icon>
    <path d="M6 6l12 12M18 6 6 18" />
  </Icon>
)

export const SmallCloseIcon = () => (
  <Icon size={16}>
    <path d="M5 5l14 14M19 5 5 19" />
  </Icon>
)

export const AdjustIcon = () => (
  <Icon size={20}>
    <path d="M9.6 6.6A2.5 2.5 0 1 1 13 8.9c-.7.3-1 .8-1 1.5v.9M12 11.3l8.6 5.3a1.3 1.3 0 0 1-.7 2.4H4.100a1.3 1.3 0 0 1-.7-2.4z" />
  </Icon>
)

/** A circle that fills and gets its check when it is on: `check-mark` in src/motion.css. */
export const CheckMark = ({ isOn }: { isOn: boolean }) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    data-on={isOn ? '' : undefined}
    className="check-mark"
  >
    <circle cx="12" cy="12" r="9.1" />
    <path pathLength="1" d="m7.9 12.4 2.8 2.8 5.4-5.9" />
  </svg>
)

export const CheckIcon = () => (
  <Icon>
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </Icon>
)

export const NightIcon = () => (
  <Icon size={16}>
    <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z" />
  </Icon>
)

export const AttentionIcon = () => (
  <Icon size={16}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7.5v5.5M12 16.4v.1" />
  </Icon>
)

export const CameraIcon = () => (
  <Icon>
    <path d="M4 8h3.2l1.6-2.5h6.4L16.8 8H20a1 1 0 0 1 1 1v9.5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z" />
    <circle cx="12" cy="13.2" r="3.6" />
  </Icon>
)

export const LaundryIcon = () => (
  <Icon size={16}>
    <path d="M12 3.5s-6 6.6-6 10.9a6 6 0 0 0 12 0C18 10.1 12 3.5 12 3.5Z" />
  </Icon>
)

export const StoredIcon = () => (
  <Icon size={16}>
    <path d="M3.5 5h17v4h-17zM5 9v10h14V9M10 13h4" />
  </Icon>
)

export const LockIcon = () => (
  <Icon size={16}>
    <path d="M7.5 11V8a4.5 4.5 0 0 1 9 0v3" />
    <rect x="5" y="11" width="14" height="9.5" rx="2" />
  </Icon>
)

/** Its parts move when it is pulled tight: `suit-up-face` in src/motion.css. */
export const BowTieIcon = () => (
  <Icon size={30}>
    <path data-wing="left" d="M10 10.5 3.5 7v10l6.5-3.5z" />
    <path data-wing="right" d="M14 10.5 20.5 7v10L14 13.5z" />
    <rect data-knot x="10" y="9.8" width="4" height="4.4" rx="1" />
  </Icon>
)
