/** Line icons of the HUD, drawn on a 16 px grid in the text colour. */
import type { ReactNode } from 'react'

function Icon({ size, children }: { size: number; children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  )
}

type Props = { size?: number }

export const SoundIcon = ({ muted, size = 16 }: Props & { muted: boolean }) => (
  <Icon size={size}>
    <path d="M2 6v4h3l4 3V3L5 6H2z" fill="currentColor" />
    {muted ? <path d="M12 6l3 4M15 6l-3 4" /> : <path d="M11.5 5.5a3.5 3.5 0 0 1 0 5M13.5 3.5a6 6 0 0 1 0 9" />}
  </Icon>
)

export const PamphletIcon = ({ size = 16 }: Props) => (
  <Icon size={size}>
    <path d="M2.5 3.5h4.5a1.5 1.5 0 0 1 1 1.4v8.2a1.5 1.5 0 0 0-1-.4H2.5V3.5Z" />
    <path d="M13.5 3.5H9a1.5 1.5 0 0 0-1 1.4v8.2a1.5 1.5 0 0 1 1-.4h4.5V3.5Z" />
  </Icon>
)

export const SettingsIcon = ({ size = 16 }: Props) => (
  <Icon size={size}>
    <path d="M2 4.5h12M2 8h12M2 11.5h12" />
    <circle cx="5" cy="4.5" r="1.5" fill="currentColor" />
    <circle cx="10.5" cy="8" r="1.5" fill="currentColor" />
    <circle cx="6.5" cy="11.5" r="1.5" fill="currentColor" />
  </Icon>
)

export const PostcardIcon = ({ size = 16 }: Props) => (
  <Icon size={size}>
    <rect x="2" y="3.2" width="12" height="9.6" rx="1.6" />
    <path d="M4.2 10.6l2.6-2.8 2.2 2.2 1.6-1.6 1.6 2.2" />
    <circle cx="11" cy="6.1" r="0.9" fill="currentColor" stroke="none" />
  </Icon>
)

export const PhotoIcon = ({ size = 16 }: Props) => (
  <Icon size={size}>
    <path d="M2 5h2.6l1.2-1.8h4.4L11.4 5H14v8H2V5Z" />
    <circle cx="8" cy="8.8" r="2.4" />
  </Icon>
)

export const ResetIcon = ({ size = 16 }: Props) => (
  <Icon size={size}>
    <circle cx="8" cy="8" r="4.5" />
    <circle cx="8" cy="8" r="1.4" fill="currentColor" />
    <path d="M8 1v2.5M8 12.5V15M1 8h2.5M12.5 8H15" />
  </Icon>
)

/** A little flag on a dotted path. */
export const TourIcon = ({ size = 16 }: Props) => (
  <Icon size={size}>
    <path d="M9 9.5V2.2l4.8 2.1L9 6.4" fill="currentColor" />
    <path d="M9 9.5c0 1.6-1.4 1.9-3.2 2S2.2 12 2.2 14" strokeDasharray="1.6 2.2" />
    <path d="M9 12.6h.01" />
  </Icon>
)

export const BackIcon = ({ size = 16 }: Props) => (
  <Icon size={size}>
    <path d="M9.8 3.2 5 8l4.8 4.8" />
  </Icon>
)

export const NextIcon = ({ size = 16 }: Props) => (
  <Icon size={size}>
    <path d="M6.2 3.2 11 8l-4.8 4.8" />
  </Icon>
)

export const DoorIcon = ({ size = 16 }: Props) => (
  <Icon size={size}>
    <path d="M2 7.5 8 2.5l6 5M3.5 6.5V13.5h9V6.5M6.5 13.5v-3.5h3v3.5" />
  </Icon>
)

export const PlayIcon = ({ size = 16 }: Props) => (
  <Icon size={size}>
    <path d="M5 3.2v9.6L12.6 8 5 3.2Z" fill="currentColor" />
  </Icon>
)

export const PauseIcon = ({ size = 16 }: Props) => (
  <Icon size={size}>
    <path d="M5.4 3.6v8.8M10.6 3.6v8.8" strokeWidth="2.4" />
  </Icon>
)
