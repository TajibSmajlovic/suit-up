import { buttonVariants } from '@/components/ui/button.tsx'

type ChoicePillsProps<Value extends string> = {
  options: readonly Value[]
  names: Readonly<Record<Value, string>>
  chosen: readonly Value[]
  onPress: (value: Value) => void
}

export function ChoicePills<Value extends string>(props: ChoicePillsProps<Value>) {
  const { options, names, chosen, onPress } = props

  return (
    <ul className="flex flex-wrap gap-2.5">
      {options.map((option) => (
        <li key={option}>
          <button
            type="button"
            aria-pressed={chosen.includes(option)}
            onClick={() => onPress(option)}
            className={buttonVariants({
              variant: chosen.includes(option) ? 'primary' : 'secondary',
              className: 'px-[18px]',
            })}
          >
            {names[option]}
          </button>
        </li>
      ))}
    </ul>
  )
}
