import { describe, expect, it } from 'vitest'
import { findChains } from '../src/domain/chains'
import { matchStudents, rankMatches } from '../src/domain/matching'
import { student } from './helpers'

describe('the scenario in the question paper', () => {
  const a = student('A', [['graphic-design', 2]], [['python', 1]])
  const b = student('B', [['python', 2]], [['graphic-design', 1]])

  it('identifies both students as exchange partners of each other', () => {
    const fromA = matchStudents(a, b)!
    const fromB = matchStudents(b, a)!
    expect(fromA.kind).toBe('perfect')
    expect(fromB.kind).toBe('perfect')
    expect(fromA.canTeachMe[0].skillId).toBe('python')
    expect(fromA.canLearnFromMe[0].skillId).toBe('graphic-design')
    expect(fromA.score).toBe(100)
  })
})

describe('scoring', () => {
  it('returns nothing for strangers with no shared skill, or for yourself', () => {
    const a = student('A', [['guitar', 3]], [['python', 1]])
    expect(matchStudents(a, student('B', [['seo', 3]], [['excel', 1]]))).toBeNull()
    expect(matchStudents(a, a)).toBeNull()
  })

  it('labels one-way matches by direction', () => {
    const me = student('me', [['guitar', 3]], [['python', 1]])
    expect(matchStudents(me, student('B', [['python', 3]], [['seo', 1]]))!.kind).toBe('learn')
    expect(matchStudents(me, student('C', [['seo', 3]], [['guitar', 1]]))!.kind).toBe('teach')
  })

  it('always ranks the weakest two-way swap above the strongest one-way match', () => {
    const me = student('me', [['guitar', 1]], [['python', 3]])
    const weakSwap = student('weak', [['python', 1]], [['guitar', 3]], ['we-eve'])
    const strongOneWay = student('strong', [['python', 3]], [])
    expect(rankMatches(me, [strongOneWay, weakSwap]).map((m) => m.student.id)).toEqual(['weak', 'strong'])
  })

  it('rewards a higher teaching level and shared free time', () => {
    const me = student('me', [['guitar', 3]], [['python', 3]])
    const expert = matchStudents(me, student('x', [['python', 3]], []))!.score
    const beginner = matchStudents(me, student('y', [['python', 1]], []))!.score
    const busy = matchStudents(me, student('z', [['python', 3]], [], ['wd-am']))!.score
    expect(expert).toBeGreaterThan(beginner)
    expect(expert).toBeGreaterThan(busy)
  })

  it('has a breakdown that adds up to the score', () => {
    const match = matchStudents(student('A', [['seo', 1]], [['python', 3]]), student('B', [['python', 2]], [['seo', 2]]))!
    expect(Math.round(match.breakdown.reduce((sum, p) => sum + p.points, 0))).toBe(match.score)
    expect(match.breakdown.reduce((sum, p) => sum + p.max, 0)).toBe(100)
  })
})

describe('3-way chains', () => {
  const a = student('A', [['guitar', 2]], [['python', 1]])
  const b = student('B', [['python', 2]], [['seo', 1]])
  const c = student('C', [['seo', 2]], [['guitar', 1]])

  it('finds the loop when no direct swap exists', () => {
    const chains = findChains(a, [a, b, c])
    expect(chains).toHaveLength(1)
    expect(chains[0].legs).toEqual([
      { teacherId: 'B', learnerId: 'A', skillId: 'python' },
      { teacherId: 'C', learnerId: 'B', skillId: 'seo' },
      { teacherId: 'A', learnerId: 'C', skillId: 'guitar' },
    ])
  })

  it('stays quiet when a direct swap already covers the skill, or the loop is broken', () => {
    const direct = student('D', [['python', 2]], [['guitar', 1]])
    expect(findChains(a, [a, b, c, direct])).toHaveLength(0)
    expect(findChains(a, [a, b])).toHaveLength(0)
  })
})
