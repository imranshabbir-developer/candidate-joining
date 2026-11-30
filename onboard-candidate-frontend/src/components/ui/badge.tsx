import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center rounded-[4px] px-2 py-0.5 text-xs font-semibold',
  {
    variants: {
      variant: {
        default: 'bg-[#deecf9] text-[#004578]',
        success: 'bg-[#dff6dd] text-[#0b6a0b]',
        warning: 'bg-[#fff4ce] text-[#835c00]',
        danger: 'bg-[#fde7e9] text-[#a4262c]',
        muted: 'bg-[#f3f2f1] text-[#605e5c]',
      },
    },
    defaultVariants: { variant: 'default' },
  },
)

export function Badge({
  className,
  variant,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & VariantProps<typeof badgeVariants>) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />
}

export function statusBadgeVariant(status: string) {
  switch (status) {
    case 'approved':
    case 'documents_verified':
      return 'success' as const
    case 'rejected':
      return 'danger' as const
    case 'under_review':
    case 'submitted':
      return 'warning' as const
    default:
      return 'muted' as const
  }
}
