import { useState } from 'react'
import { Link } from 'react-router-dom'
import { firstName } from '../ai/offline'
import type { Exchange } from '../domain/types'
import { Tile } from './Tile'
import { useApp } from './useApp'

/**
 * Every skill taught in a finished swap adds one tile. Outlined squares are waiting for the next swap.
 * With `personId`, only that student's tiles are shown: marigold for taught, teal for learned.
 */
export function TileWall({ exchanges, personId, slots }: { exchanges: Exchange[]; personId?: string; slots: number }) {
  const { student, skillName } = useApp()
  const [active, setActive] = useState<string | null>(null)
  const name = (id: string) => (student(id) ? firstName(student(id)!) : 'A student')

  const tiles = exchanges
    .flatMap((x) => x.legs.map((leg, i) => ({ ...leg, key: `${x.id}-${i}` })))
    .filter((leg) => !personId || leg.teacherId === personId || leg.learnerId === personId)
    .map((leg, i) => ({
      ...leg,
      tone: (personId ? leg.teacherId === personId : i % 2 === 0) ? ('teach' as const) : ('learn' as const),
      text: `${name(leg.teacherId)} taught ${name(leg.learnerId)} ${skillName(leg.skillId)}`,
    }))
  const empty = Math.max(0, slots - tiles.length)

  return (
    <div>
      <ul className={`grid gap-1 ${personId ? 'grid-cols-6' : 'grid-cols-6 sm:grid-cols-9 lg:grid-cols-12'}`}>
        {tiles.map((t, i) => (
          <li key={t.key} className="animate-set" style={{ animationDelay: `${i * 45}ms` }}>
            <Link
              to={`/students/${t.teacherId}`}
              aria-label={t.text}
              onPointerEnter={() => setActive(t.text)}
              onPointerLeave={() => setActive(null)}
              onFocus={() => setActive(t.text)}
              onBlur={() => setActive(null)}
              className="block rounded-md transition hover:relative hover:z-10 hover:scale-110"
            >
              <Tile skillId={t.skillId} tone={t.tone} className="aspect-square w-full" />
            </Link>
          </li>
        ))}
        {Array.from({ length: empty }, (_, i) => <li key={i} aria-hidden className="aspect-square rounded-md border border-dashed border-muted/40" />)}
      </ul>
      <p className="mt-3 min-h-6 text-muted">{active ?? (tiles.length ? `${tiles.length} ${tiles.length === 1 ? 'tile' : 'tiles'} so far. Point at one to see who taught what.` : 'The first finished swap adds the first tile.')}</p>
    </div>
  )
}
