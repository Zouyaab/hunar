import type { Match } from '../domain/matching'

/** Same colour rule as everywhere: teal = I learn, marigold = I teach. The rest is neutral. */
const PART_COLOUR = ['bg-learn', 'bg-teach', 'bg-ink', 'bg-muted', 'bg-muted']

/** The score, with a bar whose five parts show where the points came from. */
export function Score({ match, large }: { match: Match; large?: boolean }) {
  return (
    <div className={`shrink-0 ${large ? 'w-28 sm:w-36' : 'w-22 sm:w-28'}`}>
      <p className={`text-right font-display leading-none font-extrabold ${large ? 'text-5xl' : 'text-3xl'}`}>
        {match.score}<span className="sr-only"> out of 100</span>
      </p>
      <span aria-hidden className="mt-2 flex h-1.5 gap-0.5">
        {match.breakdown.map((part, i) => (
          <span key={part.label} title={`${part.label}: ${Math.round(part.points * 10) / 10} of ${part.max}`} className="overflow-hidden rounded-full bg-line" style={{ flexGrow: part.max }}>
            <span className={`block h-full ${PART_COLOUR[i]}`} style={{ width: `${(part.points / part.max) * 100}%` }} />
          </span>
        ))}
      </span>
    </div>
  )
}

/** Where every point came from. */
export function ScoreList({ match }: { match: Match }) {
  return (
    <ul className="space-y-3">
      {match.breakdown.map((part, i) => (
        <li key={part.label} className="text-sm">
          <span className="flex justify-between"><span>{part.label}</span><span className="tabular-nums">{Math.round(part.points * 10) / 10} of {part.max}</span></span>
          <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-line"><span className={`block h-full rounded-full ${PART_COLOUR[i]}`} style={{ width: `${(part.points / part.max) * 100}%` }} /></span>
        </li>
      ))}
    </ul>
  )
}

export function ScoreDetails({ match }: { match: Match }) {
  return (
    <details className="rounded-xl bg-sunken px-4">
      <summary className="min-h-11 py-2.5 font-semibold">How this score adds up</summary>
      <div className="pb-4"><ScoreList match={match} /></div>
    </details>
  )
}
