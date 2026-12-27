import type { ComponentProps, ReactNode } from 'react'

import { Sheet } from '@/components/ui/sheet.tsx'
import { copy } from '@/lib/copy.ts'

const ROW = 'flex min-h-12.5 w-full items-center justify-between gap-6 text-left'

type PropertyFieldProps = {
  property: keyof typeof copy.propertyTexts
  value: string | undefined
  isOptional?: boolean
  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
  /** The choices, shown in a sheet. */
  children: ReactNode
}

export function PropertyField(props: PropertyFieldProps) {
  const { property, value, isOptional, isOpen, onOpenChange, children } = props
  const label = copy.properties[property]

  return (
    <>
      <button type="button" onClick={() => onOpenChange(true)} className={`press ${ROW}`}>
        <span className="text-muted-foreground">{label}</span>
        {value ? (
          <span className="text-right font-semibold">{value}</span>
        ) : (
          <span className="text-muted-foreground">
            {isOptional ? copy.itemForm.none : copy.itemForm.choose}
          </span>
        )}
      </button>
      <Sheet
        title={label}
        text={copy.propertyTexts[property]}
        isOpen={isOpen}
        onOpenChange={onOpenChange}
      >
        {children}
      </Sheet>
    </>
  )
}

type TextFieldProps = Omit<ComponentProps<'input'>, 'className'> & { label: string }

export function TextField({ label, ...props }: TextFieldProps) {
  return (
    <label className={ROW}>
      <span className="shrink-0 text-muted-foreground">{label}</span>
      <input
        autoComplete="off"
        className={`h-12 min-w-0 rounded-lg text-right font-semibold placeholder:font-normal placeholder:text-muted-foreground ${props.type === 'date' ? '' : 'flex-1'}`}
        {...props}
      />
    </label>
  )
}
