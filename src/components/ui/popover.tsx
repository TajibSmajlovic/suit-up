import { Popover as Primitive } from '@base-ui/react/popover'
import type { ReactNode } from 'react'

type PopoverProps = {
  /** What the button says. */
  trigger: ReactNode
  triggerClassName: string
  title: string
  children: ReactNode
}

/** A small card with a detail that is not worth its place on the screen. A tap beside it closes it. */
export function Popover({ trigger, triggerClassName, title, children }: PopoverProps) {
  return (
    <Primitive.Root>
      <Primitive.Trigger className={triggerClassName}>{trigger}</Primitive.Trigger>
      <Primitive.Portal>
        <Primitive.Positioner align="start" sideOffset={8} collisionPadding={24} className="z-10">
          <Primitive.Popup className="max-w-(--available-width) popover rounded-2xl bg-card px-4 pt-3 pb-1 text-card-foreground shadow-control outline-none">
            <Primitive.Title className="font-semibold wrap-anywhere">{title}</Primitive.Title>
            {children}
          </Primitive.Popup>
        </Primitive.Positioner>
      </Primitive.Portal>
    </Primitive.Root>
  )
}
