import { Lottie } from 'lottie-react'
import { cn } from '@/lib/utils'

type Props = {
  src: string
  className?: string
  size?: number
}

/** Decorative floating Lottie — failures stay silent so login never breaks. */
export function FloatingLottie({ src, className, size = 96 }: Props) {
  return (
    <div
      className={cn('pointer-events-none select-none opacity-80', className)}
      style={{ width: size, height: size }}
      aria-hidden
    >
      <Lottie
        src={src}
        autoplay
        loop
        style={{ width: size, height: size }}
      />
    </div>
  )
}
