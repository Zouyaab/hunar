import { ArrowLeftRight, Bell, ChartColumn, LogOut, Moon, RotateCcw, Search, Sparkles, Sun, UserRound, Users } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { resetDemo, setUserId } from '../data/db'
import { markRead } from '../data/services'
import { awaits } from '../domain/exchange'
import type { Student } from '../domain/types'
import { Avatar, ButtonLink, formatDate } from './kit'
import { TileField } from './Tile'
import { toast, Toaster } from './toast'
import { useAiLive, useApp } from './useApp'

const NAV = [
  { to: '/market', label: 'Marketplace', short: 'Market', icon: Search },
  { to: '/matches', label: 'Matches', short: 'Matches', icon: Sparkles },
  { to: '/exchanges', label: 'My exchanges', short: 'Exchanges', icon: ArrowLeftRight },
  { to: '/community', label: 'Community', short: 'Community', icon: ChartColumn },
]

export function Layout() {
  const { db, me } = useApp()
  const { pathname } = useLocation()
  const live = useAiLive()
  const waiting = me ? db.exchanges.filter((x) => awaits(x, me.id)).length : 0
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip">
      <a href="#main" className="sr-only z-50 rounded-lg bg-ink px-4 py-2 text-bg focus:not-sr-only focus:fixed focus:top-3 focus:left-3">Skip to content</a>
      <header className="sticky top-0 z-30 border-b border-line bg-bg">
        <div className="mx-auto flex h-16 max-w-6xl items-center px-4">
          <Link to="/" className="flex items-center gap-2 font-display text-2xl font-extrabold tracking-tight" aria-label="Hunar home">
            <img src="/logo.svg" alt="" className="size-8" /> Hunar
          </Link>
          <nav aria-label="Main" className="ml-8 hidden gap-2 md:flex">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} className={({ isActive }) => `relative flex h-16 items-center px-3 font-semibold transition ${isActive ? 'nav-on text-ink' : 'text-muted hover:text-ink'}`}>
                {n.label}
                {n.to === '/exchanges' && waiting > 0 && <Count n={waiting} />}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-1">
            <ThemeButton />
            {me ? (
              <>
                <Bells me={me} />
                <AccountMenu me={me} />
              </>
            ) : (
              <>
                <Menu label="Try a demo student" className="flex min-h-11 items-center gap-2 rounded-lg px-3 font-semibold hover:bg-sunken" trigger={<><Users className="size-5" aria-hidden /><span className="hidden lg:inline">Demo students</span></>}>
                  {(close) => <DemoUsers close={close} />}
                </Menu>
                <ButtonLink to="/join" className="ml-1">Join</ButtonLink>
              </>
            )}
          </div>
        </div>
      </header>

      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:py-10"><Outlet /></main>

      <footer className="pb-20 md:pb-0">
        <div aria-hidden className="relative h-4">
          <span className="absolute inset-0"><TileField skillId="fitness" size={16} className="tile-teach" /></span>
          <span className="joint absolute inset-0"><TileField skillId="python" size={16} className="tile-learn" /></span>
        </div>
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-6 text-muted">
          <p><b className="font-display text-ink">Hunar</b> means skill, or craft, in Urdu. No money, ever.</p>
          <p className="flex items-center gap-1.5"><Sparkles className="size-4" aria-hidden />{live === null ? 'Checking AI' : live ? 'Claude AI is on' : 'AI offline mode'}</p>
        </div>
      </footer>

      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden">
        {NAV.map(({ to, short, icon: Icon }) => (
          <NavLink key={to} to={to} className={({ isActive }) => `relative flex flex-1 flex-col items-center gap-0.5 py-2 text-xs font-semibold ${isActive ? 'text-ink' : 'text-muted'}`}>
            {({ isActive }) => (
              <>
                <span className={`rounded-full px-4 py-1 ${isActive ? 'bg-teach-soft text-teach-ink' : ''}`}><Icon className="size-5" aria-hidden /></span>
                {short}
                {to === '/exchanges' && waiting > 0 && <span className="absolute top-1 left-1/2 ml-1"><Count n={waiting} /></span>}
              </>
            )}
          </NavLink>
        ))}
      </nav>
      <Toaster />
    </div>
  )
}

const Count = ({ n }: { n: number }) => (
  <span className="ml-1.5 inline-grid h-5 min-w-5 place-items-center rounded-full bg-alert px-1 text-xs font-bold text-surface">
    {n}<span className="sr-only"> waiting for you</span>
  </span>
)

const iconButton = 'relative grid size-11 place-items-center rounded-lg hover:bg-sunken'

function ThemeButton() {
  const [dark, setDark] = useState(document.documentElement.dataset.theme === 'dark')
  const toggle = () => {
    const next = dark ? 'light' : 'dark'
    document.documentElement.dataset.theme = next
    setDark(!dark)
    try {
      localStorage.setItem('hunar.theme', next)
    } catch {
      // The theme still changes; it just is not remembered.
    }
  }
  return (
    <button type="button" onClick={toggle} className={iconButton} aria-label={dark ? 'Use light theme' : 'Use dark theme'}>
      {dark ? <Sun className="size-5" /> : <Moon className="size-5" />}
    </button>
  )
}

/** A button with a panel that closes on Escape, on an outside click, or after a choice. */
function Menu({ label, trigger, children, className = iconButton, onOpen }: {
  label: string
  trigger: ReactNode
  children: (close: () => void) => ReactNode
  className?: string
  onOpen?: () => void
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const onPointer = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])
  const toggle = () => {
    if (!open) onOpen?.()
    setOpen(!open)
  }
  return (
    <div ref={ref} className="sm:relative">
      <button type="button" aria-label={label} aria-expanded={open} onClick={toggle} className={className}>{trigger}</button>
      {open && (
        <div className="absolute inset-x-3 top-17 z-40 max-h-[75dvh] animate-rise overflow-y-auto rounded-2xl border border-line bg-surface p-2 shadow-xl sm:inset-x-auto sm:top-full sm:right-0 sm:mt-2 sm:w-80">
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  )
}

function Bells({ me }: { me: Student }) {
  const { db } = useApp()
  const mine = db.notifications.filter((n) => n.userId === me.id)
  const unread = mine.filter((n) => !n.read).map((n) => n.id)
  // Remember which were new when the panel opened, because opening marks them as read.
  const [fresh, setFresh] = useState<string[]>([])
  const onOpen = () => {
    setFresh(unread)
    markRead(me.id)
  }
  return (
    <Menu
      label={`Notifications, ${unread.length} new`}
      onOpen={onOpen}
      trigger={
        <>
          <Bell className="size-5" />
          {unread.length > 0 && <span className="absolute top-1 right-1 grid h-5 min-w-5 place-items-center rounded-full bg-alert px-1 text-xs font-bold text-surface">{unread.length}</span>}
        </>
      }
    >
      {(close) => (
        <>
          <h2 className="px-3 pt-2 pb-1 text-lg">Notifications</h2>
          {!mine.length && <p className="px-3 pb-3 text-muted">Requests and answers will show up here.</p>}
          {mine.slice(0, 12).map((n) => (
            <Link key={n.id} to={`/exchanges/${n.exchangeId}`} onClick={close} className="flex items-start gap-2.5 rounded-lg px-3 py-2.5 hover:bg-sunken">
              <span className={`mt-2 size-2 shrink-0 rounded-full ${fresh.includes(n.id) ? 'bg-alert' : 'bg-line'}`} />
              <span>{n.text} <span className="text-sm text-muted">{formatDate(n.at)}</span></span>
            </Link>
          ))}
        </>
      )}
    </Menu>
  )
}

const menuItem = 'flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-2 text-left font-medium hover:bg-sunken'

function AccountMenu({ me }: { me: Student }) {
  const navigate = useNavigate()
  return (
    <Menu label={`Account: ${me.name}`} trigger={<Avatar student={me} size={36} />}>
      {(close) => (
        <>
          <p className="px-3 pt-2 pb-1 text-sm text-muted">Signed in as <span className="font-semibold text-ink">{me.name}</span></p>
          <Link to={`/students/${me.id}`} onClick={close} className={menuItem}><UserRound className="size-5" aria-hidden /> My profile</Link>
          <button type="button" className={menuItem} onClick={() => { close(); setUserId(null); navigate('/') }}><LogOut className="size-5" aria-hidden /> Log out</button>
          <div className="my-1 border-t border-line" />
          <DemoUsers close={close} />
        </>
      )}
    </Menu>
  )
}

function DemoUsers({ close }: { close: () => void }) {
  const { db, me } = useApp()
  const navigate = useNavigate()
  const become = (s: Student) => {
    close()
    setUserId(s.id)
    toast(`You are now ${s.name}`)
    if (!me) navigate('/matches')
  }
  const reset = () => {
    if (!confirm('Reset all demo data? New profiles and exchanges will be removed.')) return
    close()
    resetDemo()
    toast('Demo data is back to the start')
  }
  return (
    <>
      <h2 className="px-3 pt-2 pb-1 text-base">Switch demo student</h2>
      {db.students.filter((s) => s.id !== me?.id).map((s) => (
        <button key={s.id} type="button" className={menuItem} onClick={() => become(s)}><Avatar student={s} size={30} /> {s.name}</button>
      ))}
      <button type="button" className={`${menuItem} text-alert`} onClick={reset}><RotateCcw className="size-5" aria-hidden /> Reset demo data</button>
    </>
  )
}
