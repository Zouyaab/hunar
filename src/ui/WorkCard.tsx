import { Download, ExternalLink, FileText, Presentation, Trash2, Upload } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import { firstName } from '../ai/offline'
import { checkWorkFile, openWork, shareWork, unshareWork } from '../data/services'
import type { Exchange, Student, WorkSample } from '../domain/types'
import { MAX_WORK_FILES, MAX_WORK_MB, WORK_ACCEPT, workBy } from '../domain/work'
import { Button, Field, formatDate } from './kit'
import { toast } from './toast'

const fileSize = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`)

/** Like attempt() in toast.tsx, for actions that take a moment. */
async function tryTo(action: () => Promise<unknown>, success?: string): Promise<boolean> {
  try {
    await action()
    if (success) toast(success)
    return true
  } catch (error) {
    toast(error instanceof Error ? error.message : 'That did not work. Try again.', 'bad')
    return false
  }
}

/** Appears once a swap is accepted: each student shares files that show what they can do. */
export function WorkCard({ x, me, partners }: { x: Exchange; me: Student; partners: Student[] }) {
  const picker = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [title, setTitle] = useState('')
  const [busy, setBusy] = useState(false)
  const mine = workBy(x, me.id)

  const choose = async (picked?: File) => {
    if (picker.current) picker.current.value = '' // so the same file can be chosen again
    if (!picked || !(await tryTo(() => checkWorkFile(picked)))) return
    setFile(picked)
    setTitle(picked.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').slice(0, 80))
  }
  const share = async (event: FormEvent) => {
    event.preventDefault()
    if (!file) return
    setBusy(true)
    if (await tryTo(() => shareWork(x.id, me.id, title, file), 'Your work is shared')) setFile(null)
    setBusy(false)
  }

  return (
    <section className="card p-5 sm:p-7" aria-labelledby="work-heading">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="work-heading" className="text-xl">Show your work</h2>
        {!file && mine.length < MAX_WORK_FILES && <Button look="quiet" onClick={() => picker.current?.click()}><Upload className="size-4" aria-hidden />Add a file</Button>}
      </div>
      <p className="mt-2 text-muted">Share projects that show what you can do. PDF or PowerPoint, up to {MAX_WORK_MB} MB each.</p>
      <input ref={picker} type="file" accept={WORK_ACCEPT} hidden aria-label="Work file" onChange={(e) => void choose(e.target.files?.[0])} />

      {file && (
        <form onSubmit={share} className="mt-5 space-y-4 rounded-lg bg-sunken p-4">
          <Field label="Title" hint={`${file.name}, ${fileSize(file.size)}`}><input required autoFocus maxLength={80} className="control" value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
          <div className="flex flex-wrap gap-3">
            <Button type="submit" disabled={busy}>{busy ? 'Sharing' : `Share with ${partners.map(firstName).join(' and ')}`}</Button>
            <Button look="quiet" disabled={busy} onClick={() => setFile(null)}>Cancel</Button>
          </div>
        </form>
      )}

      <div className="mt-6 space-y-6">
        {partners.map((p) => <WorkList key={p.id} heading={`${firstName(p)}’s work`} empty={`${firstName(p)} has not shared anything yet.`} items={workBy(x, p.id)} />)}
        <WorkList heading="Your work" empty="You have not shared anything yet." items={mine}
          onRemove={(w) => confirm(`Remove “${w.title}”? The file will be deleted.`) && void tryTo(() => unshareWork(x.id, me.id, w.id), 'File removed')} />
      </div>
    </section>
  )
}

function WorkList({ heading, empty, items, onRemove }: { heading: string; empty: string; items: WorkSample[]; onRemove?: (work: WorkSample) => void }) {
  return (
    <div>
      <h3 className="font-semibold">{heading}</h3>
      {items.length ? (
        <ul className="mt-2 divide-y divide-line rounded-lg border border-line">
          {items.map((w) => {
            const pdf = w.kind === 'pdf'
            const Icon = pdf ? FileText : Presentation
            const Action = pdf ? ExternalLink : Download
            return (
              <li key={w.id} className="flex items-center gap-3 p-3">
                <span className={`grid size-11 shrink-0 place-items-center rounded-lg ${pdf ? 'bg-learn-soft text-learn-ink' : 'bg-teach-soft text-teach-ink'}`}><Icon className="size-5" aria-hidden /></span>
                <div className="min-w-0 flex-1">
                  <p className="leading-snug font-semibold wrap-anywhere">{w.title}</p>
                  <p className="text-sm text-muted">{pdf ? 'PDF' : 'PowerPoint'}, {fileSize(w.size)}, {formatDate(w.at)}</p>
                </div>
                <Button look="quiet" aria-label={`${pdf ? 'Open' : 'Download'} ${w.title}`} onClick={() => void tryTo(() => openWork(w))}><Action className="size-4" aria-hidden /><span className="hidden sm:inline">{pdf ? 'Open' : 'Download'}</span></Button>
                {onRemove && <button type="button" aria-label={`Remove ${w.title}`} onClick={() => onRemove(w)} className="grid size-11 shrink-0 place-items-center rounded-lg text-muted hover:bg-sunken hover:text-alert"><Trash2 className="size-4.5" /></button>}
              </li>
            )
          })}
        </ul>
      ) : <p className="mt-1 text-sm text-muted">{empty}</p>}
    </div>
  )
}
