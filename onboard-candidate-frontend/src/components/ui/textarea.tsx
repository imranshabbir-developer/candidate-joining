import * as React from 'react'
import { cn } from '@/lib/utils'

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.ComponentProps<'textarea'>>(
  ({ className, ...props }, ref) => (
    <textarea
      className={cn(
        'flex min-h-[88px] w-full rounded-[6px] border border-[#8a8886] bg-white px-3 py-2 text-sm text-[#1b1b1b] placeholder:text-[#a19f9d] focus-visible:border-[#0078d4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0078d4]/25 disabled:bg-[#f3f2f1]',
        className,
      )}
      ref={ref}
      {...props}
    />
  ),
)
Textarea.displayName = 'Textarea'
