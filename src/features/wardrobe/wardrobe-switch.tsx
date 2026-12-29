import { Link } from '@tanstack/react-router'
import { useState } from 'react'

import { OpenBelowIcon } from '@/components/icons.tsx'
import { buttonVariants } from '@/components/ui/button.tsx'
import { Sheet } from '@/components/ui/sheet.tsx'
import type { Item, WardrobeId } from '@/domain/item.ts'
import { itemsIn, type Wardrobe } from '@/domain/wardrobe.ts'
import { copy } from '@/lib/copy.ts'

import { WardrobeOptions } from './wardrobe-options.tsx'

type WardrobeSwitchProps = {
  wardrobes: readonly Wardrobe[]
  chosen: Wardrobe
  items: readonly Item[]
  onChoose: (id: WardrobeId) => void
}

/** The name of the open wardrobe, as the title of its screen. A tap leads to all of them. */
export function WardrobeSwitch({ wardrobes, chosen, items, onChoose }: WardrobeSwitchProps) {
  const [isOpen, setIsOpen] = useState(false)
  const canMove = wardrobes.length > 1 && itemsIn(chosen, items).length > 0
  const action = buttonVariants({ variant: 'ghost', className: 'justify-start px-5' })

  return (
    <>
      <button
        type="button"
        aria-label={copy.wardrobes.switch(chosen.name)}
        onClick={() => setIsOpen(true)}
        className="-my-1.5 flex min-h-12 press items-center gap-1.5 text-left"
      >
        <span className="wrap-anywhere">{chosen.name}</span>
        <OpenBelowIcon />
      </button>
      <Sheet
        title={copy.wardrobes.title}
        text={copy.wardrobes.text}
        isOpen={isOpen}
        onOpenChange={setIsOpen}
      >
        <WardrobeOptions
          wardrobes={wardrobes}
          items={items}
          chosenId={chosen.id}
          onPress={({ id }) => {
            setIsOpen(false)
            onChoose(id)
          }}
        />
        <nav aria-label={copy.wardrobes.title} className="-mx-2 mt-4 flex flex-col">
          <Link to="/wardrobe/new" className={action}>
            {copy.wardrobes.add}
          </Link>
          {canMove && (
            <Link to="/wardrobe/move" className={action}>
              {copy.wardrobes.move}
            </Link>
          )}
          <Link to="/wardrobe/edit" className={action}>
            {copy.wardrobes.editTitle}
          </Link>
        </nav>
      </Sheet>
    </>
  )
}
