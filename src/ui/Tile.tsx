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

/** The top of a student's card: one bright block for each skill they teach or want. */
export function SkillStrip({ skillIds, className = 'h-16', icon = 'size-7' }: { skillIds: string[]; className?: string; icon?: string }) {
  return (
    <div aria-hidden className={`flex overflow-hidden bg-sunken ${className}`}>
      {skillIds.map((id) => (
        <span key={id} className="grid flex-1 place-items-center text-[#1b1f3a]" style={{ background: lookOf(id).colour }}><SkillIcon skillId={id} className={icon} /></span>
      ))}
    </div>
  )
}
