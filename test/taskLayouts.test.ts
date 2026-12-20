import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { listLayout, timelineLayout } from '../src/lib/utils/taskLayouts.ts'

const dated = (id: string, orderValue: number, startDateISO: string) => ({ id, orderValue, startDateISO })
const children = [dated('undated', 1, ''), dated('later', 2, '2026-12-20'), dated('sooner', 3, '2026-12-10')]

describe('listLayout', () => {
  it('keeps the order, keeps the dropped date and adds no gap', () => {
    assert.deepEqual(listLayout.sortChildren(children), children)
    assert.deepEqual(listLayout.dropChanges(children, 1), {})
    assert.equal(listLayout.marginBelow(children, 1), 0)
  })
})

describe('timelineLayout', () => {
  const siblings = timelineLayout.sortChildren(children)

  it('sorts dated tasks chronologically, then undated tasks', () => {
    assert.deepEqual(siblings.map(task => task.id), ['sooner', 'later', 'undated'])
  })

  it('dates a drop one day before the next dated task, or after the last dated one', () => {
    assert.deepEqual(timelineLayout.dropChanges(siblings, 0), { startDateISO: '2026-12-09', startTime: '' })
    assert.equal(timelineLayout.dropChanges(siblings, 1).startDateISO, '2026-12-19')
    assert.equal(timelineLayout.dropChanges(siblings, 2).startDateISO, '')
    assert.equal(timelineLayout.dropChanges(siblings.slice(0, 2), 2).startDateISO, '2026-12-21')
  })

  it('keeps the date when dropping between siblings on the same day or one day apart', () => {
    const sameDay = [dated('first', 1, '2026-12-10'), dated('second', 2, '2026-12-10'), dated('third', 3, '2026-12-11')]
    assert.equal(timelineLayout.dropChanges(sameDay, 1).startDateISO, '2026-12-10')
    assert.equal(timelineLayout.dropChanges(sameDay, 2).startDateISO, '2026-12-10')
  })

  it('spaces dated tasks by the days between them', () => {
    assert.equal(timelineLayout.marginBelow(siblings, 0), 4)
    assert.equal(timelineLayout.marginBelow(siblings, 1), 0)
  })
})
