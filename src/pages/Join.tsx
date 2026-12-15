import { useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { setUserId } from '../data/db'
import { isProfileReady, logIn, signUp } from '../data/services'
import { Avatar, Button, Field } from '../ui/kit'
import { SwapTicket } from '../ui/SwapTicket'
import { toast } from '../ui/toast'
import { useApp, useTitle } from '../ui/useApp'

export function Join() {
  useTitle('Join')
  const { db, me } = useApp()
  const navigate = useNavigate()
  const state = useLocation().state as { from?: string; teach?: string; learn?: string } | null
  const [mode, setMode] = useState<'sign up' | 'log in'>('sign up')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [errors, setErrors] = useState<{ name?: string; email?: string }>({})
  const isNew = mode === 'sign up'
  const [submitted, setSubmitted] = useState(false)

  if (me && !submitted) return <Navigate to={state?.from ?? (isProfileReady(me) ? '/matches' : '/profile')} replace />

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const found: typeof errors = {}
    if (isNew && name.trim().length < 2) found.name = 'Enter your name.'
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) found.email = 'Enter a full email address, like name@university.edu.'
    setErrors(found)
    if (found.name || found.email) return
    try {
      setSubmitted(true)
      if (isNew) {
        signUp(name, email)
        navigate('/profile', { state, replace: true })
      } else {
        const student = logIn(email)
        toast(`Welcome back, ${student.name.split(' ')[0]}`)
        navigate(state?.from ?? '/matches', { replace: true })
      }
    } catch (error) {
      setSubmitted(false)
      setErrors({ email: error instanceof Error ? error.message : 'That did not work. Try again.' })
    }
  }

  return (
    <div className="mx-auto grid max-w-5xl gap-8 md:grid-cols-[1.1fr_1fr]">
      <form onSubmit={submit} noValidate className="card space-y-5 self-start p-6 sm:p-8">
        <SwapTicket teach={state?.teach ?? 'graphic-design'} learn={state?.learn ?? 'python'} teachLabel={state?.teach ? 'You teach' : 'Someone teaches'} learnLabel={state?.learn ? 'You learn' : 'and learns'} />
        <h1 className="text-4xl tracking-[-0.035em]">{isNew ? 'Join Hunar' : 'Log in'}</h1>
        {isNew && <Field label="Name" error={errors.name}><input className="control" autoComplete="name" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} aria-invalid={Boolean(errors.name)} /></Field>}
        <Field label="Email" error={errors.email} hint="Partners see this only after you both accept a swap."><input className="control" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={Boolean(errors.email)} /></Field>
        <Button type="submit" className="w-full">{isNew ? 'Create profile' : 'Log in'}</Button>
        <p className="text-center text-muted">
          {isNew ? 'Already joined?' : 'New here?'}{' '}
          <button type="button" className="min-h-11 font-semibold text-ink underline" onClick={() => { setMode(isNew ? 'log in' : 'sign up'); setErrors({}) }}>{isNew ? 'Log in' : 'Create a profile'}</button>
        </p>
        <p className="text-sm text-muted">This demo has no passwords. Your data stays in this browser.</p>
      </form>
      <section className="p-2 sm:p-4">
        <h2 className="text-xl">Or explore as a demo student</h2>
        <p className="mt-1 mb-4 text-muted">Ayesha and Bilal are the perfect swap from the challenge brief.</p>
        <div className="grid gap-2">
          {db.students.slice(0, 6).map((s) => (
            <button key={s.id} type="button" onClick={() => setUserId(s.id)} className="card flex items-center gap-3 p-3 text-left transition hover:-translate-y-0.5 hover:shadow-md">
              <Avatar student={s} size={40} />
              <span><span className="block font-semibold">{s.name}</span><span className="text-sm text-muted">{s.department}</span></span>
            </button>
          ))}
        </div>
      </section>
    </div>
  )
}
