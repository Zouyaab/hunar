/**
 * WORK SAMPLES: after a swap is accepted, each student can share a few files that show what they can do.
 * Pure rules only. The files themselves are stored by src/data/files.ts.
 */
import { ExchangeError, isActive, participants } from './exchange'
import type { Exchange, WorkKind, WorkSample } from './types'

export const MAX_WORK_FILES = 5
export const MAX_WORK_MB = 15
export const WORK_ACCEPT = '.pdf,.ppt,.pptx'

/** Every real file starts with a signature, so a renamed file is caught here. */
const SIGNATURES: Record<string, { kind: WorkKind; bytes: number[] }> = {
  pdf: { kind: 'pdf', bytes: [0x25, 0x50, 0x44, 0x46] },
  pptx: { kind: 'slides', bytes: [0x50, 0x4b, 0x03, 0x04] },
  ppt: { kind: 'slides', bytes: [0xd0, 0xcf, 0x11, 0xe0] },
}

/** `head` is the first few bytes of the file. Returns the kind, or throws a readable error. */
export function checkFile(name: string, size: number, head: Uint8Array): WorkKind {
  const type = SIGNATURES[name.split('.').pop()?.toLowerCase() ?? '']
  if (!type) throw new ExchangeError('Choose a PDF or PowerPoint file.')
  if (size > MAX_WORK_MB * 1024 * 1024) throw new ExchangeError(`That file is too big. The limit is ${MAX_WORK_MB} MB.`)
  if (!type.bytes.every((byte, i) => head[i] === byte)) throw new ExchangeError('That file is damaged, or it is not a real PDF or PowerPoint.')
  return type.kind
}

export const canShareWork = (x: Exchange, userId: string) => participants(x).includes(userId) && (isActive(x) || x.status === 'completed')

export const workBy = (x: Exchange, userId: string): WorkSample[] => (x.work ?? []).filter((w) => w.byId === userId)

export function addWork(x: Exchange, sample: WorkSample): Exchange {
  if (!canShareWork(x, sample.byId)) throw new ExchangeError('You can share work once the swap is accepted.')
  if (!sample.title.trim()) throw new ExchangeError('Give your work a title.')
  if (workBy(x, sample.byId).length >= MAX_WORK_FILES) throw new ExchangeError(`You can share up to ${MAX_WORK_FILES} files. Remove one first.`)
  return { ...x, work: [...(x.work ?? []), { ...sample, title: sample.title.trim() }] }
}

export function removeWork(x: Exchange, userId: string, workId: string): Exchange {
  if (!workBy(x, userId).some((w) => w.id === workId)) throw new ExchangeError('You can only remove your own files.')
  return { ...x, work: x.work?.filter((w) => w.id !== workId) }
}
