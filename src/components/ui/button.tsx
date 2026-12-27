import { Button as ButtonPrimitive } from '@base-ui/react/button'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from 'cn'

/** Also styles a link that looks like a button: `<Link className={buttonVariants()}>`. */
export const buttonVariants = cva(
  'inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full text-base font-semibold whitespace-nowrap transition-transform duration-150 ease-out select-none active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100 data-disabled:pointer-events-none data-disabled:bg-disabled data-disabled:text-disabled-foreground',
  {
    variants: {
      variant: {
        primary: 'bg-primary text-primary-foreground',
        secondary: 'bg-secondary text-secondary-foreground',
        ghost: 'text-foreground',
      },
      size: {
        default: 'px-7',
        icon: 'w-12',
      },
    },
    defaultVariants: { variant: 'primary', size: 'default' },
  },
)

type ButtonProps = Omit<ButtonPrimitive.Props, 'className'> &
  VariantProps<typeof buttonVariants> & { className?: string }

export function Button({ className, variant, size, ...props }: ButtonProps) {
  return <ButtonPrimitive className={cn(buttonVariants({ variant, size }), className)} {...props} />
}
