import { Switch as SwitchPrimitive } from '@base-ui/react/switch'

type SwitchProps = Pick<SwitchPrimitive.Root.Props, 'checked' | 'onCheckedChange' | 'disabled'>

/** Its name comes from the `<label>` around it, which is also what a finger hits. */
export function Switch(props: SwitchProps) {
  return (
    <SwitchPrimitive.Root
      className="inline-flex h-8 w-13 shrink-0 items-center rounded-full border-2 border-input bg-card px-0.5 data-checked:border-primary data-checked:bg-primary"
      {...props}
    >
      <SwitchPrimitive.Thumb className="size-5 rounded-full bg-input transition-transform data-checked:translate-x-5.5 data-checked:bg-primary-foreground motion-reduce:transition-none" />
    </SwitchPrimitive.Root>
  )
}
