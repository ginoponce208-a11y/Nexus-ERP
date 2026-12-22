// shadcn/ui Button, adaptado para NEXUS
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../../utils/cn'
import type { ComponentProps } from 'react'
const styles = cva(
  'btn inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors disabled:opacity-50',
  {
    variants: {
      variant: { default: 'primary', outline: 'outline-btn', ghost: 'ghost', danger: 'danger' },
      size: { default: 'normal', sm: 'small', icon: 'icon' },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
)
export function Button({
  variant,
  size,
  asChild,
  className,
  type = 'button',
  ...props
}: ComponentProps<'button'> & VariantProps<typeof styles> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : 'button'
  return (
    <Comp {...(!asChild && { type })} className={cn(styles({ variant, size }), className)} {...props} />
  )
}
