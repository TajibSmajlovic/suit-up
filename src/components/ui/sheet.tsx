import { Drawer } from '@base-ui/react/drawer'
import type { ReactNode } from 'react'

import { copy } from '@/lib/copy.ts'

import { CloseIcon } from '../icons.tsx'
import { buttonVariants } from './button.tsx'

type SheetProps = {
  title: string
  text?: string | undefined
  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
  /** For a search: its results keep their place above the keyboard, and the sheet its height. */
  isTall?: boolean
  children: ReactNode
}

/** Slides up over the screen for one question. A swipe down, Back or a tap beside it closes it. */
export function Sheet({ title, text, isOpen, onOpenChange, isTall, children }: SheetProps) {
  return (
    <Drawer.Root open={isOpen} onOpenChange={(open) => onOpenChange(open)}>
      <Drawer.Portal>
        <Drawer.Backdrop className="sheet-backdrop" />
        <Drawer.Viewport className="fixed inset-0 flex items-end justify-center">
          <Drawer.Popup
            className={`max-h-[85dvh] w-full max-w-md sheet touch-auto overflow-y-auto overscroll-contain rounded-t-[28px] bg-background px-6 pt-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] outline-none ${isTall ? 'min-h-[85dvh]' : ''}`}
          >
            <Drawer.Content>
              <div className="flex items-start justify-between gap-2">
                <Drawer.Title className="pt-1 text-heading">{title}</Drawer.Title>
                <Drawer.Close
                  aria-label={copy.close}
                  className={buttonVariants({
                    variant: 'ghost',
                    size: 'icon',
                    className: '-mt-1 -mr-3 -mb-2',
                  })}
                >
                  <CloseIcon />
                </Drawer.Close>
              </div>
              {text && (
                <Drawer.Description className="pr-9 text-pretty text-muted-foreground">
                  {text}
                </Drawer.Description>
              )}
              <div className="mt-5">{children}</div>
            </Drawer.Content>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  )
}
