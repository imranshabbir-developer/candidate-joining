import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import * as React from 'react'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[6px] text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0078d4]/40 disabled:pointer-events-none disabled:opacity-50 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default:
          'bg-[#0078d4] text-white hover:bg-[#106ebe] hover:text-white focus-visible:text-white',
        secondary: 'bg-[#f3f2f1] text-[#1b1b1b] hover:bg-[#e1dfdd] hover:text-[#1b1b1b]',
        outline:
          'border border-[#8a8886] bg-white text-[#1b1b1b] hover:bg-[#f3f2f1] hover:text-[#1b1b1b]',
        ghost: 'bg-transparent text-[#1b1b1b] hover:bg-[#f3f2f1] hover:text-[#1b1b1b]',
        danger:
          'bg-[#d13438] text-white hover:bg-[#a4262c] hover:text-white focus-visible:text-white',
      },
      size: {
        default: 'h-9 px-4 py-2',
        sm: 'h-8 px-3 text-xs',
        lg: 'h-10 px-6',
        icon: 'h-9 w-9',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button'
    return <Comp className={cn(buttonVariants({ variant, size }), className)} ref={ref} {...props} />
  },
)
Button.displayName = 'Button'

export { buttonVariants }
