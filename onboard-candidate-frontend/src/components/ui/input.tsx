import * as React from 'react'
import { cn } from '@/lib/utils'

export const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<'input'>>(
  ({ className, type, ...props }, ref) => (
    <input
      type={type}
      className={cn(
        'flex h-10 w-full rounded-[6px] border border-[#605e5c] bg-white px-3 py-2 text-sm text-[#1b1b1b] shadow-none transition-colors placeholder:text-[#8a8886] focus-visible:border-[#0078d4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0078d4]/25 disabled:cursor-not-allowed disabled:bg-[#f3f2f1]',
        className,
      )}
      ref={ref}
      {...props}
    />
  ),
)
Input.displayName = 'Input'
