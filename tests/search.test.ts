import { expect, it } from 'vitest'
import { BASE_SKILLS } from '../src/domain/catalog'
import { searchStudents, type Filters } from '../src/domain/search'
import { skillGaps } from '../src/domain/suggestions'
import { student } from './helpers'

const skill = (id: string) => BASE_SKILLS.find((s) => s.id === id)
const all: Filters = { text: '', category: '', level: 0, slot: '' }
const people = [
  student('dev', [['python', 3], ['guitar', 1]], [['seo', 1]]),
  student('artist', [['graphic-design', 1]], [['python', 1]], ['wd-am']),
]
const ids = (filters: Partial<Filters>) => searchStudents(people, { ...all, ...filters }, skill).map((s) => s.id)

it('finds students by skill name, category, level and free time', () => {
  expect(ids({})).toEqual(['dev', 'artist'])
  expect(ids({ text: 'PYTHON' })).toEqual(['dev'])
  expect(ids({ category: 'design' })).toEqual(['artist'])
  expect(ids({ level: 2 })).toEqual(['dev'])
  expect(ids({ slot: 'wd-am' })).toEqual(['artist'])
})

it('applies category and level to the same skill, not to two different ones', () => {
  expect(ids({ category: 'music', level: 3 })).toEqual([])
})

it('suggests the skill that would unlock a two-way swap', () => {
  const me = student('me', [['cooking', 2]], [['python', 1]])
  expect(skillGaps(me, people)).toMatchObject([{ skillId: 'seo', toLearn: ['python'] }])
})
