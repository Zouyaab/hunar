/**
 * Every skill has its own tile pattern, inspired by the glazed tilework of Sindh.
 * The category picks the shape, and the skill's place in that category picks how the shape is turned.
 * Nothing is random, so a skill looks the same on every screen.
 */
import { useId } from 'react'
import { BASE_SKILLS, CATEGORIES } from '../domain/catalog'
import type { CategoryId } from '../domain/types'

export type Tone = 'teach' | 'learn'

type Colour = 'a' | 'b' | 'c'
/** One quarter of a tile in a 50 by 50 box, as layers. a = background, b = main shape, c = accent. */
const SHAPES: Record<CategoryId, [Colour, string][]> = {
  // Steps, like pixels
  tech: [['b', 'M50 0V50H0V34H17V17H34V0Z'], ['c', 'M36 36H50V50H36Z']],
  // Quarter circles
  design: [['b', 'M50 0A50 50 0 0 0 0 50H50Z'], ['c', 'M50 26A24 24 0 0 0 26 50H50Z']],
  // Rings, like a lens
  media: [['b', 'M50 3A47 47 0 0 0 3 50H50Z'], ['a', 'M50 18A32 32 0 0 0 18 50H50Z'], ['c', 'M50 32A18 18 0 0 0 32 50H50Z']],
  // Blades that spread outwards
  business: [['b', 'M0 0 50 50H0Z'], ['c', 'M0 0H25L50 50Z']],
  // Leaves that meet, like two voices
  language: [['b', 'M0 0A50 50 0 0 1 50 50A50 50 0 0 1 0 0Z'], ['c', 'M39 4L46 11L39 18L32 11Z']],
  // Waves
  music: [['b', 'M50 0A50 50 0 0 1 0 50V0Z'], ['a', 'M36 0A36 36 0 0 1 0 36V0Z'], ['c', 'M21 0A21 21 0 0 1 0 21V0Z']],
  // Open pages
  academic: [['b', 'M0 0 50 25V50L0 25Z'], ['c', 'M0 36 28 50H0Z']],
  // A faceted star
  life: [['b', 'M50 50V0L34 34Z'], ['c', 'M50 50H0L34 34Z']],
}

/** How far to turn each of the four quarters on the spot. */
const TURNS = [[0, 0, 0, 0], [180, 180, 180, 180], [0, 180, 0, 180], [0, 270, 180, 90]]

function styleOf(skillId: string): { category: CategoryId; variant: number } {
  const known = BASE_SKILLS.find((s) => s.id === skillId)
  if (known) return { category: known.category, variant: BASE_SKILLS.filter((s) => s.category === known.category).indexOf(known) }
  // Skills that students add themselves get a fixed pattern from the letters in their name.
  const sum = [...skillId].reduce((total, letter) => total + letter.charCodeAt(0), 0)
  return { category: CATEGORIES[sum % CATEGORIES.length].id, variant: sum % 8 }
}

/** The drawing itself, in a 100 by 100 box. Colours come from the .tile-* classes in index.css. */
function Drawing({ skillId }: { skillId: string }) {
  const { category, variant } = styleOf(skillId)
  // After the four turns are used up, the next four skills swap the background and shape colours.
  const [a, b] = variant % 8 < 4 ? ['var(--t1)', 'var(--t2)'] : ['var(--t2)', 'var(--t1)']
  const colours = { a, b, c: 'var(--t3)' }
  return (
    <>
      <rect width="100" height="100" fill={a} />
      {SHAPES[category].map(([colour, path], layer) =>
        TURNS[variant % 4].map((turn, i) => (
          // Drawn 2% larger than needed, so no hairline shows where two quarters meet.
          <path key={`${layer}-${i}`} d={path} fill={colours[colour]} transform={`rotate(${i * 90} 50 50) rotate(${turn} 25 25) translate(-0.5 -0.5) scale(1.02)`} />
        )),
      )}
    </>
  )
}

/** One tile. Decorative: the skill's name is always written next to it. */
export function Tile({ skillId, tone, className = 'size-12' }: { skillId: string; tone: Tone; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden className={`tile-${tone} shrink-0 rounded-md ${className}`}><Drawing skillId={skillId} /></svg>
  )
}

/** A surface covered in one skill's tile. It fills its parent. */
export function TileField({ skillId, size = 48, className }: { skillId: string; size?: number; className: string }) {
  const id = useId()
  return (
    <svg aria-hidden className={`block size-full ${className}`}>
      <defs><pattern id={id} width={size} height={size} patternUnits="userSpaceOnUse" viewBox="0 0 100 100"><Drawing skillId={skillId} /></pattern></defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  )
}

/** A strip made from a student's own skills: what they teach, then what they want. No two students look alike. */
export function SkillStrip({ teaches, wants, size = 32, className = 'h-16' }: { teaches: string[]; wants: string[]; size?: number; className?: string }) {
  return (
    <div aria-hidden className={`flex overflow-hidden bg-sunken ${className}`}>
      {teaches.map((id) => <span key={id} className="min-w-0 flex-1"><TileField skillId={id} size={size} className="tile-teach" /></span>)}
      {wants.map((id) => <span key={id} className="min-w-0 flex-1"><TileField skillId={id} size={size} className="tile-learn" /></span>)}
    </div>
  )
}
