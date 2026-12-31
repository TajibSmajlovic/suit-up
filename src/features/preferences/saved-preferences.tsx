import { Button } from '@/components/ui/button.tsx'
import type { Item, ItemId } from '@/domain/item.ts'
import type { PreferenceChange } from '@/domain/preferences.ts'
import type { Wardrobe } from '@/domain/wardrobe.ts'
import { copy } from '@/lib/copy.ts'

type Props = {
  wardrobe: Wardrobe
  items: readonly Item[]
  isPending: boolean
  onChange: (change: PreferenceChange) => void
}

export function SavedPreferences({ wardrobe, items, isPending, onChange }: Props) {
  const saved = wardrobe.preferences
  if (!saved || (!saved.favorites.length && !saved.excluded.length)) return null
  const names = new Map(items.map((item) => [item.id, item.name]))
  const text = copy.preferences
  const row = (ids: ItemId[], change: PreferenceChange, label: string) => (
    <li
      className="flex items-center justify-between gap-2 border-b py-2 last:border-0"
      key={ids.join()}
    >
      <span className="min-w-0 text-sm wrap-anywhere">
        {text.join(ids.map((id) => names.get(id) ?? text.missing))}
      </span>
      <Button
        className="px-2 text-sm"
        variant="ghost"
        disabled={isPending}
        onClick={() => onChange(change)}
      >
        {label}
      </Button>
    </li>
  )
  return (
    <section aria-labelledby="preferences" className="-mx-2 mt-4 rounded-[28px] bg-card p-5">
      <h2 id="preferences" className="text-section wrap-anywhere">
        {text.list(wardrobe.name)}
      </h2>
      {saved.favorites.length > 0 && (
        <>
          <h3 className="mt-4 font-semibold">{text.favorites}</h3>
          <p className="mt-1 text-sm text-muted-foreground">{text.hint}</p>
          <ul>
            {saved.favorites.map((favorite) =>
              row(Object.values(favorite), { favorite, enabled: false }, text.unfavorite),
            )}
          </ul>
        </>
      )}
      {saved.excluded.length > 0 && (
        <>
          <h3 className="mt-4 font-semibold">{text.pairs}</h3>
          <ul>
            {saved.excluded.map((exclude) => row(exclude, { exclude, enabled: false }, text.allow))}
          </ul>
        </>
      )}
    </section>
  )
}
