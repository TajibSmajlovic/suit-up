import { Button as ButtonPrimitive } from '@base-ui/react/button'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from 'cn'

const variants = cva(
  'press inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full text-base font-semibold whitespace-nowrap data-disabled:pointer-events-none data-disabled:bg-disabled data-disabled:shadow-none data-disabled:text-disabled-foreground',
  {
    variants: {
      variant: {
        primary: 'bg-primary text-primary-foreground',
        secondary: 'bg-secondary text-secondary-foreground shadow-control',
        ghost: 'text-foreground',
      },
      size: {
        default: 'px-7',
        icon: 'w-12',
        /** An icon with its name below it. */
        stacked: 'h-13 w-14 flex-col gap-0.5 text-sm font-medium [&_svg]:size-5.5',
      },
    },
    defaultVariants: { variant: 'primary', size: 'default' },
  },
)

type ButtonStyle = VariantProps<typeof variants> & { className?: string | undefined }

/** Also styles a link that looks like a button: `<Link className={buttonVariants()}>`. */
export const buttonVariants = (style?: ButtonStyle): string => cn(variants(style))

type ButtonProps = Omit<ButtonPrimitive.Props, 'className'> & ButtonStyle

export function Button({ className, variant, size, ...props }: ButtonProps) {
  return <ButtonPrimitive className={buttonVariants({ variant, size, className })} {...props} />
}
