import { Badge, statusBadgeVariant } from '@/components/ui/badge'

export function StatusBadge({ status, label }: { status: string; label?: string }) {
  return <Badge variant={statusBadgeVariant(status)}>{label || status.replaceAll('_', ' ')}</Badge>
}
