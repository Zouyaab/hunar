import { describe, expect, it } from 'vitest'
import { accept, cancel } from '../src/domain/exchange'
import type { Exchange, WorkSample } from '../src/domain/types'
import { addWork, checkFile, MAX_WORK_FILES, MAX_WORK_MB, removeWork, workBy } from '../src/domain/work'

const pending: Exchange = {
  id: 'x', initiatorId: 'A', message: '', status: 'pending', acceptedBy: ['A'], reviews: [], createdAt: '', updatedAt: '',
  legs: [{ teacherId: 'A', learnerId: 'B', skillId: 'graphic-design' }, { teacherId: 'B', learnerId: 'A', skillId: 'python' }],
}
const sample = (id: string, byId: string): WorkSample => ({ id, byId, title: 'Posters', fileName: 'posters.pdf', kind: 'pdf', size: 10, at: '' })
const bytes = (text: string) => new TextEncoder().encode(text)

describe('work samples', () => {
  it('opens to both students only after the swap is accepted', () => {
    expect(() => addWork(pending, sample('1', 'A'))).toThrow()
    const both = addWork(addWork(accept(pending, 'B'), sample('1', 'A')), sample('2', 'B'))
    expect(workBy(both, 'A')).toHaveLength(1)
    expect(workBy(both, 'B')).toHaveLength(1)
    expect(() => addWork(both, sample('3', 'stranger'))).toThrow()
    expect(() => addWork(cancel(both, 'A'), sample('3', 'A'))).toThrow()
  })

  it('limits the number of files and lets students remove only their own', () => {
    let x = accept(pending, 'B')
    for (let i = 0; i < MAX_WORK_FILES; i++) x = addWork(x, sample(`${i}`, 'A'))
    expect(() => addWork(x, sample('extra', 'A'))).toThrow()
    expect(() => removeWork(x, 'B', '0')).toThrow()
    expect(workBy(removeWork(x, 'A', '0'), 'A')).toHaveLength(MAX_WORK_FILES - 1)
  })

  it('accepts real PDF and PowerPoint files only', () => {
    expect(checkFile('Posters.PDF', 10, bytes('%PDF-1.7'))).toBe('pdf')
    expect(checkFile('talk.pptx', 10, bytes('PK\u0003\u0004'))).toBe('slides')
    expect(checkFile('old.ppt', 10, new Uint8Array([0xd0, 0xcf, 0x11, 0xe0]))).toBe('slides')
    expect(() => checkFile('page.html', 10, bytes('<html>'))).toThrow()
    expect(() => checkFile('renamed.pdf', 10, bytes('<html>'))).toThrow()
    expect(() => checkFile('huge.pdf', MAX_WORK_MB * 1024 * 1024 + 1, bytes('%PDF-1.7'))).toThrow()
  })
})
