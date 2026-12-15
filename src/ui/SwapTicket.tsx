import { ArrowLeftRight } from 'lucide-react'

/** The app's signature element: one ticket, two halves. What you teach, and what you learn for it. */
export function SwapTicket({ teach, learn, teachLabel = 'You teach', learnLabel = 'You learn', large }: {
  teach: string
  learn: string
  teachLabel?: string
  learnLabel?: string
  large?: boolean
}) {
  const half = `flex min-w-0 flex-1 flex-col justify-center ${large ? 'py-5 sm:py-7' : 'py-3'}`
  const name = `font-display font-bold leading-tight break-words ${large ? 'text-xl sm:text-3xl' : 'text-base'}`
  return (
    <div className="relative flex overflow-hidden rounded-xl">
      <div className={`${half} bg-teach-soft text-teach-ink ${large ? 'pr-8 pl-5 sm:pl-7' : 'pr-7 pl-4'}`}>
        <span className="text-sm">{teachLabel}</span>
        <span className={name}>{teach}</span>
      </div>
      <div className={`${half} bg-learn-soft text-learn-ink ${large ? 'pr-5 pl-8 sm:pl-10' : 'pr-4 pl-7'}`}>
        <span className="text-sm">{learnLabel}</span>
        <span className={name}>{learn}</span>
      </div>
      <span aria-hidden className={`absolute top-1/2 left-1/2 grid -translate-1/2 place-items-center rounded-full bg-surface text-ink ${large ? 'size-12' : 'size-9'}`}>
        <ArrowLeftRight className={large ? 'size-6' : 'size-4'} />
      </span>
    </div>
  )
}
