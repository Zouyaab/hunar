import { CircleAlert, CircleCheck } from 'lucide-react'
import { useSyncExternalStore } from 'react'

interface Toast {
  id: number
  text: string
  tone: 'good' | 'bad'
}

let toasts: Toast[] = []
let nextId = 1
const listeners = new Set<() => void>()
const set = (next: Toast[]) => {
  toasts = next
  listeners.forEach((l) => l())
}
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

export function toast(text: string, tone: Toast['tone'] = 'good') {
  const id = nextId++
  set([...toasts.slice(-1), { id, text, tone }]) // never more than two at once
  setTimeout(() => set(toasts.filter((t) => t.id !== id)), 4500)
}

/** Run an action, then show either the success text or the reason it failed. */
export function attempt(action: () => void, success?: string): boolean {
  try {
    action()
    if (success) toast(success)
    return true
  } catch (error) {
    toast(error instanceof Error ? error.message : 'That did not work. Try again.', 'bad')
    return false
  }
}

export function Toaster() {
  const items = useSyncExternalStore(subscribe, () => toasts)
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-24 z-50 flex flex-col items-center gap-2 md:bottom-8">
      {items.map((t) => (
        <div key={t.id} className="flex max-w-md animate-rise items-center gap-3 rounded-xl bg-ink px-4 py-3 font-medium text-bg shadow-lg">
          {t.tone === 'good' ? <CircleCheck className="size-5 shrink-0" aria-hidden /> : <CircleAlert className="size-5 shrink-0" aria-hidden />}
          {t.text}
        </div>
      ))}
    </div>
  )
}
