/** Every skill has a bright tile: the category picks the colour, the skill picks the icon. */
import {
  AppWindow, Atom, BarChart3, BookOpen, Box, Brain, Brush, Calculator, Camera, Clapperboard, Code, Coffee, Cpu, Dumbbell, Film, Guitar, Languages,
  Lightbulb, Megaphone, MessageCircle, Mic, NotebookPen, Palette, PenLine, PenTool, Pencil, Podcast, Ruler, Search, Shapes, ShieldCheck, Table2,
  TerminalSquare, UtensilsCrossed, type LucideIcon,
} from 'lucide-react'
import { BASE_SKILLS } from '../domain/catalog'
import type { CategoryId } from '../domain/types'

export const CATEGORY_COLOUR: Record<CategoryId, string> = {
  tech: '#8cbcff', design: '#ff9dbb', media: '#c5a8ff', business: '#ffb37c', language: '#7be3c3', music: '#ffa3e0', academic: '#ffdb5c', life: '#b7e86a',
}

const SKILL_ICON: Record<string, LucideIcon> = {
  python: Code, 'web-dev': AppWindow, react: Atom, cpp: TerminalSquare, java: Coffee, 'data-analysis': BarChart3, 'machine-learning': Brain,
  'cyber-security': ShieldCheck, arduino: Cpu, 'graphic-design': Palette, 'ui-ux': Shapes, 'logo-design': PenTool, '3d-modeling': Box, cad: Ruler,
  'video-editing': Clapperboard, photography: Camera, 'motion-graphics': Film, podcasting: Podcast, 'digital-marketing': Megaphone, seo: Search,
  'content-writing': PenLine, 'public-speaking': Mic, excel: Table2, english: MessageCircle, arabic: Languages, turkish: Languages, chinese: Languages,
  guitar: Guitar, calligraphy: Brush, sketching: Pencil, calculus: Calculator, physics: Lightbulb, 'research-writing': NotebookPen,
  cooking: UtensilsCrossed, fitness: Dumbbell,
}

/** Skills that students add themselves get a book on a friendly yellow. */
function lookOf(skillId: string) {
  const category = BASE_SKILLS.find((s) => s.id === skillId)?.category ?? 'academic'
  return { colour: CATEGORY_COLOUR[category], Icon: SKILL_ICON[skillId] ?? BookOpen }
}

export function SkillIcon({ skillId, className }: { skillId: string; className?: string }) {
  const { Icon } = lookOf(skillId)
  return <Icon aria-hidden className={className} />
}

/** One tile. Decorative: the skill's name is always written next to it. It is an SVG so that it also works inside diagrams. */
export function Tile({ skillId, className = 'size-12' }: { skillId: string; className?: string }) {
  const { colour, Icon } = lookOf(skillId)
  return (
    <svg viewBox="0 0 100 100" aria-hidden className={`shrink-0 ${className}`}>
      <rect width="100" height="100" rx="24" fill={colour} />
      <Icon x={23} y={23} width={54} height={54} color="#1b1f3a" strokeWidth={2} />
    </svg>
  )
}

/** Bold colours for the covers: a background that white text can sit on, and a bright accent. */
const COVER: Record<CategoryId, { ground: string; accent: string }> = {
  tech: { ground: '#2f3bd6', accent: '#ff5c8a' }, design: { ground: '#7b3fe4', accent: '#ffc233' }, media: { ground: '#c2255c', accent: '#ffd43b' },
  business: { ground: '#c2410c', accent: '#ffe066' }, language: { ground: '#0b7a75', accent: '#8ce99a' }, music: { ground: '#a61e9c', accent: '#74c0fc' },
  academic: { ground: '#1864ab', accent: '#ffd43b' }, life: { ground: '#237a34', accent: '#ffe066' },
}

/**
 * The picture for a skill, drawn in code. All sizes are in cqw (1% of the cover's own width),
 * so the same cover works as a small thumbnail and as a large picture.
 */
export function SkillCover({ skillId, name, label, also, className = 'aspect-[16/10]' }: {
  skillId: string
  name: string
  label: string
  /** A second skill, shown as a small tile beside the main one. */
  also?: string
  className?: string
}) {
  const { ground, accent } = COVER[BASE_SKILLS.find((s) => s.id === skillId)?.category ?? 'academic']
  return (
    <span aria-hidden className={`@container relative isolate block overflow-hidden text-white ${className}`} style={{ background: ground }}>
      <span className="absolute -top-[30%] -left-[14%] -z-10 aspect-square w-[46%] rounded-full border-[3cqw] border-white/10" />
      <span className="absolute -right-[10%] -bottom-[26%] -z-10 aspect-square w-[52%] rounded-full" style={{ background: accent }} />
      <span className="absolute top-[11%] left-[7%] max-w-[64%] text-left">
        <span className="block text-[4.8cqw] font-medium">{label}</span>
        <span className="mt-[1cqw] block text-[9cqw] leading-[1.04] font-extrabold tracking-tight">{name}</span>
      </span>
      {also && <span className="absolute right-[37%] bottom-[9%] w-[15%] -rotate-8"><Tile skillId={also} className="block w-full drop-shadow-lg" /></span>}
      <span className="absolute right-[8%] bottom-[12%] grid aspect-square w-[27%] rotate-6 place-items-center rounded-[5cqw] bg-white text-[#1b1f3a] shadow-2xl"><SkillIcon skillId={skillId} className="size-[58%]" /></span>
    </span>
  )
}
