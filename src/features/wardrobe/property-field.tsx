import type { ComponentProps, ReactNode } from 'react'

import { AttentionIcon } from '@/components/icons.tsx'
import { Sheet } from '@/components/ui/sheet.tsx'
import { Switch } from '@/components/ui/switch.tsx'
import { copy } from '@/lib/copy.ts'

const LAYOUT = 'flex min-h-12.5 items-center justify-between text-left'
const ROW = `${LAYOUT} w-full gap-6`
/** Wider than the other rows, so its text stays in line with theirs. */
const UNSURE_ROW = `${LAYOUT} -mx-3 mb-1 w-[calc(100%+1.5rem)] gap-4 rounded-2xl bg-card px-3`

type PropertyFieldProps = {
  property: keyof typeof copy.propertyTexts
  value: string | undefined
  isOptional?: boolean
  isUnsure?: boolean
  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
  /** The choices, shown in a sheet. */
  children: ReactNode
}

export function PropertyField(props: PropertyFieldProps) {
  const { property, value, isOptional, isUnsure, isOpen, onOpenChange, children } = props
  const label = copy.properties[property]

  return (
    <>
      <FieldButton
        label={label}
        value={value}
        placeholder={isOptional ? copy.itemForm.none : copy.itemForm.choose}
        isUnsure={isUnsure}
        onClick={() => onOpenChange(true)}
      />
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

type FieldButtonProps = {
  label: string
  value: string | undefined
  /** Shown while there is no value. */
  placeholder: string
  isUnsure?: boolean | undefined
  onClick: () => void
}

/** A row that opens the choices for its value. */
export function FieldButton({ label, value, placeholder, isUnsure, onClick }: FieldButtonProps) {
  return (
    <button type="button" onClick={onClick} className={`press ${isUnsure ? UNSURE_ROW : ROW}`}>
      <Label isUnsure={isUnsure}>{label}</Label>
      {value ? (
        <span className="text-right font-semibold">{value}</span>
      ) : (
        <span className="text-muted-foreground">{placeholder}</span>
      )}
    </button>
  )
}

type TextFieldProps = Omit<ComponentProps<'input'>, 'className'> & {
  label: string
  isUnsure?: boolean
}

export function TextField({ label, isUnsure, ...props }: TextFieldProps) {
  return (
    <label className={isUnsure ? UNSURE_ROW : ROW}>
      <Label isUnsure={isUnsure}>{label}</Label>
      <input
        autoComplete="off"
        className={`h-12 min-w-0 rounded-lg text-right font-semibold placeholder:font-normal placeholder:text-muted-foreground ${props.type === 'date' ? '' : 'flex-1'}`}
        {...props}
      />
    </label>
  )
}

type SwitchFieldProps = {
  label: string
  isOn: boolean
  isUnsure?: boolean
  isDisabled?: boolean
  onChange: (isOn: boolean) => void
}

/** A row for a property that an item has or does not have. */
export function SwitchField({ label, isOn, isUnsure, isDisabled, onChange }: SwitchFieldProps) {
  return (
    <label className={isUnsure ? UNSURE_ROW : ROW}>
      <Label isUnsure={isUnsure}>{label}</Label>
      <Switch
        checked={isOn}
        disabled={isDisabled}
        onCheckedChange={(checked) => onChange(checked)}
      />
    </label>
  )
}

type LabelProps = { isUnsure: boolean | undefined; children: string }

function Label({ isUnsure, children }: LabelProps) {
  return (
    <span
      className={`flex flex-wrap items-center gap-x-2.5 text-muted-foreground ${isUnsure ? '' : 'shrink-0'}`}
    >
      {children}
      {isUnsure && (
        <span className="flex items-center gap-1 text-sm font-semibold text-brand">
          <AttentionIcon />
          {copy.itemForm.check}
        </span>
      )}
    </span>
  )
}
