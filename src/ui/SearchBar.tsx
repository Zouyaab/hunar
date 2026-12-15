import { Search } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'

/**
 * One search for the whole app. On the marketplace it filters as you type; elsewhere it takes you there.
 * `hero` is the large white version on the home page.
 */
export function SearchBar({ className, hero }: { className: string; hero?: boolean }) {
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
      <input
        type="search"
        aria-label="Search skills, students or departments"
        placeholder="What do you want to learn?"
        value={text}
        onChange={(e) => change(e.target.value)}
        className={`control min-w-0 flex-1 rounded-r-none! border-r-0! py-0! ${hero ? 'h-14 border-white! bg-white! px-3.5! text-[#26282b]! sm:px-5! sm:text-lg! scheme-light placeholder:text-[#62646a]!' : 'h-11'}`}
      />
      {hero ? (
        <button type="submit" className="h-14 shrink-0 rounded-r-lg bg-[#2fcf8b] px-5 font-bold text-[#06251a] hover:bg-[#4fdda0] sm:px-9 sm:text-lg">Search</button>
      ) : (
        <button type="submit" aria-label="Search" className="grid h-11 w-13 shrink-0 place-items-center rounded-r-lg bg-ink text-bg hover:opacity-90"><Search className="size-5" /></button>
      )}
    </form>
  )
}
