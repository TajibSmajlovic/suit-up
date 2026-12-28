import { useMutation } from '@tanstack/react-query'
import { createFileRoute, useRouter } from '@tanstack/react-router'

import { BackLink } from '@/components/back-link.tsx'
import { saveWardrobeMutation } from '@/data/wardrobes.ts'
import { wardrobeIdSchema } from '@/domain/item.ts'
import type { Wardrobe } from '@/domain/wardrobe.ts'
import { WardrobeForm } from '@/features/wardrobe/wardrobe-form.tsx'
import { copy, pageTitle } from '@/lib/copy.ts'
import { leaveTo } from '@/lib/leave-to.ts'

export const Route = createFileRoute('/wardrobe/new')({
  head: () => ({ meta: [{ title: pageTitle(copy.wardrobes.add) }] }),
  component: NewWardrobeScreen,
})

function NewWardrobeScreen() {
  const router = useRouter()
  const { mutate, isPending } = useMutation(saveWardrobeMutation)

  function save(draft: Omit<Wardrobe, 'id'>) {
    const id = wardrobeIdSchema.parse(crypto.randomUUID())
    mutate(
      { wardrobe: { id, ...draft } },
      { onSuccess: () => leaveTo(router, { to: '/wardrobe' }) },
    )
  }

  return (
    <>
      <BackLink to="/wardrobe">{copy.nav.wardrobe}</BackLink>
      <h1 className="text-title">{copy.wardrobes.add}</h1>
      <p className="mt-0.5 text-pretty text-muted-foreground">{copy.wardrobes.addText}</p>
      <WardrobeForm isSaving={isPending} onSave={save} />
    </>
  )
}
