import { Tile } from './Tile'
import { useApp } from './useApp'

/**
 * The app's signature element: what you teach and what you learn, locked together.
 * The stepped joint in the middle is the same one that joins the two halves of the logo.
 */
export function SwapTicket({ teach, learn, teachLabel = 'You teach', learnLabel = 'You learn', large }: {
  /** Skill ids */
  teach: string
  learn: string
  teachLabel?: string
  learnLabel?: string
  large?: boolean
}) {
  const { skillName } = useApp()
  const half = `relative flex min-w-0 flex-col ${large ? 'gap-4 p-4 sm:gap-5 sm:p-6' : 'gap-2.5 p-3.5 sm:flex-row sm:items-center sm:gap-3'}`
  const name = `block font-display leading-tight font-bold break-words ${large ? 'text-base sm:text-2xl' : 'text-base'}`
  const tile = large ? 'size-16 sm:size-24' : 'size-10 sm:size-12'
  return (
    // The key replays the animation whenever the pair changes.
    <div key={`${teach}-${learn}`} className="relative isolate grid grid-cols-2 overflow-hidden rounded-xl">
      <div className="absolute inset-0 -z-10 animate-from-left bg-teach-soft" />
      <div className="joint absolute inset-0 -z-10 animate-from-right bg-learn-soft" />
      <div className={`${half} pr-4! text-teach-ink sm:pr-7!`}>
        <Tile skillId={teach} tone="teach" className={tile} />
        <span className="min-w-0"><span className="text-sm">{teachLabel}</span><span className={name}>{skillName(teach)}</span></span>
      </div>
      <div className={`${half} pr-2! pl-6! text-learn-ink sm:pl-9!`}>
        <Tile skillId={learn} tone="learn" className={tile} />
        <span className="min-w-0"><span className="text-sm">{learnLabel}</span><span className={name}>{skillName(learn)}</span></span>
      </div>
    </div>
  )
}
