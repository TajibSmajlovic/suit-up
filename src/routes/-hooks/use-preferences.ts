import { useMutation } from '@tanstack/react-query'

import { showToast } from '@/components/ui/toaster.tsx'
import { preferenceMutation } from '@/data/wardrobes.ts'
import type { PreferenceChange } from '@/domain/preferences.ts'
import { copy } from '@/lib/copy.ts'

import { useWardrobe } from './use-wardrobe.ts'

export function usePreferences() {
  const { chosen } = useWardrobe()
  const { mutate, isPending } = useMutation(preferenceMutation)
  const text = copy.preferences

  function save(change: PreferenceChange, onSaved?: () => void) {
    const id = chosen.id
    const message =
      'favorite' in change
        ? change.enabled
          ? text.saved
          : text.removed
        : change.enabled
          ? text.excluded
          : text.allowed
    mutate(
      { id, change },
      {
        onSuccess: () => {
          onSaved?.()
          showToast(message, {
            label: copy.undo,
            onPress: () =>
              mutate(
                { id, change: { ...change, enabled: !change.enabled } },
                { onError: () => showToast(text.failed) },
              ),
          })
        },
        onError: () => showToast(text.failed),
      },
    )
  }
  return { save, isPending }
}
