import { describe, expect, it } from 'vitest'
import { accept, awaits, cancel, complete, reject, review, schedule } from '../src/domain/exchange'
import { reputationOf } from '../src/domain/reputation'
import type { Exchange, Session } from '../src/domain/types'
import { student } from './helpers'

const swap = (): Exchange => ({
  id: 'x', initiatorId: 'A', message: '', status: 'pending', acceptedBy: ['A'], reviews: [], createdAt: '', updatedAt: '',
  legs: [{ teacherId: 'A', learnerId: 'B', skillId: 'graphic-design' }, { teacherId: 'B', learnerId: 'A', skillId: 'python' }],
})
const chain = (): Exchange => ({
  ...swap(),
  legs: [{ teacherId: 'B', learnerId: 'A', skillId: 'python' }, { teacherId: 'C', learnerId: 'B', skillId: 'seo' }, { teacherId: 'A', learnerId: 'C', skillId: 'guitar' }],
})
const tomorrow: Session = { at: new Date(Date.now() + 864e5).toISOString(), minutes: 60, mode: 'online', place: 'Meet link' }

describe('exchange lifecycle', () => {
  it('runs from request to review', () => {
    let x = accept(swap(), 'B')
    expect(x.status).toBe('accepted')
    x = schedule(x, 'A', tomorrow)
    x = complete(x, 'B')
    x = review(x, { byId: 'A', aboutId: 'B', rating: 5, text: 'Great' })
    expect(x.status).toBe('completed')
    const rep = reputationOf(student('B', [], []), [x])
    expect(rep).toMatchObject({ rating: 5, hours: 1, badges: ['first-swap'] })
  })

  it('needs a yes from everyone in a 3-way chain', () => {
    const once = accept(chain(), 'B')
    expect(once.status).toBe('pending')
    expect(awaits(once, 'C')).toBe(true)
    expect(accept(once, 'C').status).toBe('accepted')
  })

  it('blocks moves that break the rules', () => {
    expect(() => accept(swap(), 'A')).toThrow() // cannot accept your own request
    expect(() => accept(swap(), 'stranger')).toThrow()
    expect(() => cancel(swap(), 'stranger')).toThrow()
    expect(() => accept(reject(swap(), 'B'), 'B')).toThrow() // already declined
    expect(() => complete(swap(), 'A')).toThrow() // never scheduled
    expect(() => schedule(accept(swap(), 'B'), 'A', { ...tomorrow, at: '2020-01-01T10:00' })).toThrow()
    expect(() => review(swap(), { byId: 'A', aboutId: 'B', rating: 5, text: '' })).toThrow()
  })
})
