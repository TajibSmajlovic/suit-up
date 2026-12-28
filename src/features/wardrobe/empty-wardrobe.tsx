import { Link } from '@tanstack/react-router'

import trousers from '@/assets/drawings/gray-trousers.svg'
import shirt from '@/assets/drawings/light-blue-shirt.svg'
import sneakers from '@/assets/drawings/white-sneakers.svg'
import { EmptyState } from '@/components/screen.tsx'
import { buttonVariants } from '@/components/ui/button.tsx'
import { copy } from '@/lib/copy.ts'

/** Clothes without color, for a place where nothing is yet. */
export function FadedClothes() {
  return (
    <div className="mb-7 flex h-40 items-end justify-center gap-3.5 opacity-35 grayscale">
      {[shirt, trousers, sneakers].map((drawing) => (
        <img key={drawing} src={drawing} alt="" className="h-full w-24 object-contain" />
      ))}
    </div>
  )
}

export function EmptyWardrobe() {
  return (
    <EmptyState
      art={<FadedClothes />}
      title={copy.wardrobe.empty.title}
      text={copy.wardrobe.empty.text}
      action={
        <Link to="/add" className={buttonVariants()}>
          {copy.wardrobe.empty.action}
        </Link>
      }
    />
  )
}
