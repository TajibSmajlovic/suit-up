import { Popover as Primitive } from '@base-ui/react/popover'
import type { ReactNode } from 'react'

type PopoverProps = {
  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
  trigger: ReactNode
  triggerClassName: string
  title: string
  children: ReactNode
}

/** A small card with a detail that is not worth its place on the screen. A tap beside it closes it. */
export function Popover({
  isOpen,
  onOpenChange,
  trigger,
  triggerClassName,
  title,
  children,
}: PopoverProps) {
  return (
    <Primitive.Root open={isOpen} onOpenChange={(open) => onOpenChange(open)}>
      <Primitive.Trigger className={triggerClassName}>{trigger}</Primitive.Trigger>
      <Primitive.Portal>
        <Primitive.Positioner align="start" sideOffset={8} collisionPadding={24} className="z-10">
          <Primitive.Popup className="max-h-(--available-height) w-80 max-w-(--available-width) popover overflow-y-auto rounded-3xl bg-card px-5 pt-4 pb-2 text-card-foreground shadow-control outline-none">
            <Primitive.Title className="text-section wrap-anywhere">{title}</Primitive.Title>
            {children}
          </Primitive.Popup>
        </Primitive.Positioner>
      </Primitive.Portal>
    </Primitive.Root>
  )
}
