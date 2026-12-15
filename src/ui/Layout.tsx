import { ArrowLeftRight, Bell, ChartColumn, LogOut, Moon, RotateCcw, Search, Sparkles, Sun, UserRound, Users } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { resetDemo, setUserId } from '../data/db'
import { markRead } from '../data/services'
import { CATEGORIES } from '../domain/catalog'
import { awaits } from '../domain/exchange'
import type { Student } from '../domain/types'
import { Avatar, ButtonLink, formatDate } from './kit'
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
  const waiting = me ? db.exchanges.filter((x) => awaits(x, me.id)).length : 0
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip">
      <a href="#main" className="sr-only z-50 rounded-lg bg-ink px-4 py-2 text-bg focus:not-sr-only focus:fixed focus:top-3 focus:left-3">Skip to content</a>
      <header className="sticky top-0 z-30 border-b border-line bg-surface">
        <div className={`${page} flex h-16 items-center gap-6 lg:h-19`}>
          <Link to="/" className="flex items-center gap-2 font-logo text-2xl font-extrabold tracking-tight" aria-label="Hunar home">
            <img src="/logo.svg" alt="" className="size-8" /> Hunar
          </Link>
          <SearchBar className="hidden flex-1 lg:flex" />
          <div className="ml-auto flex items-center gap-1">
            <nav aria-label="Main" className="mr-2 hidden lg:flex">
              {NAV.slice(1).map((n) => (
                <NavLink key={n.to} to={n.to} className={({ isActive }) => `flex min-h-11 items-center px-3 font-semibold transition hover:text-brand-text ${isActive ? 'text-brand-text' : 'text-muted'}`}>
                  {n.label}
                  {n.to === '/exchanges' && waiting > 0 && <Count n={waiting} />}
                </NavLink>
              ))}
            </nav>
            <ThemeButton />
            {me ? (
              <>
                <Bells me={me} />
                <AccountMenu me={me} />
              </>
            ) : (
              <>
                <Menu label="Try a demo student" trigger={<Users className="size-5" aria-hidden />}>
                  {(close) => <DemoUsers close={close} />}
                </Menu>
                <ButtonLink to="/join" className="ml-1">Join</ButtonLink>
              </>
            )}
          </div>
        </div>
      </header>
      <div className={`${page} pt-3 lg:hidden`}><SearchBar className="flex" /></div>
      <CategoryBar />

      {/* The dashboard sits on grey, so that its white panels stand out. */}
      <main id="main" className={`flex-1 ${pathname.startsWith('/exchanges') ? 'bg-sunken' : ''}`}><div className={`${page} py-8`}><Outlet /></div></main>

      <Footer />

      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden">
        {NAV.map(({ to, short, icon: Icon }) => (
          <NavLink key={to} to={to} className={({ isActive }) => `relative flex flex-1 flex-col items-center gap-1 border-t-3 pt-2 pb-2 text-xs font-semibold ${isActive ? 'border-brand text-brand-text' : 'border-transparent text-muted'}`}>
            <Icon className="size-5.5" aria-hidden />
            {short}
            {to === '/exchanges' && waiting > 0 && <span className="absolute top-0.5 left-1/2 ml-1"><Count n={waiting} /></span>}
          </NavLink>
        ))}
      </nav>
      <Toaster />
    </div>
  )
}

const page = 'mx-auto w-full max-w-[78rem] px-4 sm:px-6'

/** One search for the whole app. On the marketplace it filters as you type; elsewhere it takes you there. */
function SearchBar({ className }: { className: string }) {
  const { pathname } = useLocation()
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const [draft, setDraft] = useState('')
  const onMarket = pathname === '/market'
  const text = onMarket ? (params.get('q') ?? '') : draft

  const change = (value: string) => {
    if (!onMarket) return setDraft(value)
    setParams((old) => {
      const next = new URLSearchParams(old)
      if (value) next.set('q', value)
      else next.delete('q')
      return next
    }, { replace: true })
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (onMarket) return
    navigate(draft.trim() ? `/market?q=${encodeURIComponent(draft.trim())}` : '/market')
    setDraft('')
  }
  return (
    <form role="search" onSubmit={submit} className={className}>
      <input type="search" aria-label="Search skills, students or departments" placeholder="What do you want to learn today?" value={text} onChange={(e) => change(e.target.value)} className="control h-11 min-w-0 flex-1 rounded-r-none! border-r-0! py-0!" />
      <button type="submit" aria-label="Search" className="grid h-11 w-13 shrink-0 place-items-center rounded-r-lg bg-ink text-bg hover:opacity-90"><Search className="size-5" /></button>
    </form>
  )
}

function CategoryBar() {
  const { pathname } = useLocation()
  const [params] = useSearchParams()
  const current = pathname === '/market' ? (params.get('category') ?? '') : null
  return (
    <nav aria-label="Categories" className="border-b border-line bg-surface">
      <ul className={`${page} scroll-row flex gap-6 lg:justify-between`}>
        {[{ id: '', name: 'All students' }, ...CATEGORIES].map(({ id, name }) => (
          <li key={id} className="shrink-0">
            <Link to={id ? `/market?category=${id}` : '/market'} aria-current={current === id ? 'page' : undefined} className={`flex min-h-11 items-center border-b-3 pt-0.5 transition hover:border-brand hover:text-ink ${current === id ? 'border-brand font-semibold text-ink' : 'border-transparent text-muted'}`}>{name}</Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}

function Footer() {
  const { me } = useApp()
  const live = useAiLive()
  const columns = [
    { title: 'Categories', links: CATEGORIES.slice(0, 4).map((c) => ({ to: `/market?category=${c.id}`, label: c.name })) },
    { title: 'More categories', links: CATEGORIES.slice(4).map((c) => ({ to: `/market?category=${c.id}`, label: c.name })) },
    { title: 'Explore', links: NAV.map((n) => ({ to: n.to, label: n.label })) },
    { title: 'Your account', links: me ? [{ to: `/students/${me.id}`, label: 'My profile' }, { to: '/profile', label: 'Edit my skills' }] : [{ to: '/join', label: 'Join Hunar' }] },
  ]
  return (
    <footer className="border-t border-line bg-surface pb-20 lg:pb-0">
      <div className={`${page} grid grid-cols-2 gap-x-6 gap-y-8 py-10 sm:grid-cols-4`}>
        {columns.map((c) => (
          <div key={c.title}>
            <h2 className="mb-2 text-base">{c.title}</h2>
            <ul>{c.links.map((l) => <li key={l.to}><Link to={l.to} className="inline-flex min-h-9 items-center text-muted hover:text-ink hover:underline">{l.label}</Link></li>)}</ul>
          </div>
        ))}
      </div>
      <div className={page}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line py-6 text-muted">
          <p className="flex flex-wrap items-center gap-x-3"><b className="font-logo text-xl text-ink">Hunar</b> Means skill, or craft, in Urdu. No money, ever.</p>
          <p className="flex items-center gap-1.5"><Sparkles className="size-4" aria-hidden />{live === null ? 'Checking AI' : live ? 'Claude AI is on' : 'AI offline mode'}</p>
        </div>
      </div>
    </footer>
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
