import { useMutation } from '@tanstack/react-query'
import { createFileRoute, useNavigate } from '@tanstack/react-router'

import { BackLink } from '@/components/back-link.tsx'
import { saveItemsMutation } from '@/data/items.ts'
import { withGraphic } from '@/domain/item.ts'
import { hasOutfit, suitUpWith } from '@/domain/plan.ts'
import { WearSummary } from '@/features/history/wear-summary.tsx'
import { messageAround } from '@/features/outfit/outfit-text.ts'
import { ItemDetails } from '@/features/wardrobe/item-details.tsx'
import { copy } from '@/lib/copy.ts'

import { useMakeOutfit } from '../../-hooks/use-make-outfit.ts'
import { useWardrobe } from '../../-hooks/use-wardrobe.ts'
import { useWear } from '../../-hooks/use-wear.ts'
import { useItem } from './-hooks/use-item.ts'

export const Route = createFileRoute('/wardrobe/$itemId/')({
  component: ItemScreen,
})

const ORIGINS = { today: '/', history: '/history', wardrobe: '/wardrobe' } as const

function ItemScreen() {
  const item = useItem()
  const { from = 'wardrobe', ...filters } = Route.useSearch()
  const { wardrobes, chosen } = useWardrobe()
  const { makeOutfit } = useMakeOutfit()
  const navigate = useNavigate()
  const { mutate: save } = useMutation(saveItemsMutation)
  const { today, stats } = useWear()
  const wear = stats.get(item.id)
  const isOpen = item.wardrobeId === chosen.id
  const wardrobe = wardrobes.find(({ id }) => id === item.wardrobeId)

  const suitUpWithItem = () =>
    makeOutfit(({ plan, conditions }) => {
      const next = suitUpWith(item, plan, conditions, Math.random())
      if (hasOutfit(next.answer)) void navigate({ to: '/' })

      return { ...next, message: messageAround(item, plan.occasion, next, conditions.weather) }
    })

  return (
    <>
      <BackLink to={ORIGINS[from]} search={from === 'wardrobe' ? filters : {}}>
        {copy.nav[from]}
      </BackLink>
      <ItemDetails
        item={item}
        otherWardrobe={isOpen ? undefined : wardrobe?.name}
        wear={<WearSummary stats={wear} today={today} />}
        daysWorn={wear?.total}
        onSuitUp={isOpen && item.status === 'clean' ? suitUpWithItem : undefined}
        onStatusChange={(status) => save({ items: [{ ...item, status }] })}
        onGraphicChange={(hasGraphic) => save({ items: [withGraphic(item, hasGraphic)] })}
      />
    </>
  )
}
