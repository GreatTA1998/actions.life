import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  assertIsoDate,
  isValidISODate,
  mcpDefaultTimeZone,
  taskSchema
} from '../src/lib/db/models/taskSchema.ts'

const maintained = { onList: true, orderValue: 1, treeISOs: [], rootID: 'root' }

describe('taskSchema defaults (match prior Task.js)', () => {
  it('fills the same field defaults when only maintained keys are set', () => {
    const task = taskSchema.parse({ ...maintained })
    assert.equal(task.name, '')
    assert.equal(task.notes, '')
    assert.equal(task.duration, 30)
    assert.equal(task.parentID, '')
    assert.equal(task.startTime, '')
    assert.equal(task.startDateISO, '')
    assert.equal(task.iconURL, '')
    assert.equal(task.templateID, '')
    assert.equal(task.isDone, false)
    assert.equal(task.imageDownloadURL, '')
    assert.equal(task.imageFullPath, '')
    assert.equal(task.childrenLayout, 'normal')
    assert.equal(task.photoLayout, 'split-view')
    assert.equal(task.isCollapsed, false)
    assert.deepEqual(task.tagIDs, [])
    assert.equal(task.timeZone, Intl.DateTimeFormat().resolvedOptions().timeZone)
  })
})

describe('mcpDefaultTimeZone', () => {
  it('uses the stored user zone, else UTC', () => {
    assert.equal(mcpDefaultTimeZone(undefined, 'Asia/Taipei'), 'Asia/Taipei')
    assert.equal(mcpDefaultTimeZone('', 'Asia/Taipei'), 'Asia/Taipei')
    assert.equal(mcpDefaultTimeZone(undefined, undefined), 'UTC')
    assert.equal(mcpDefaultTimeZone(undefined, ''), 'UTC')
  })

  it('prefers an explicit tool input', () => {
    assert.equal(mcpDefaultTimeZone('America/New_York', 'Asia/Taipei'), 'America/New_York')
  })
})

describe('ISO date validation', () => {
  it('accepts empty and real calendar days', () => {
    assert.equal(isValidISODate(''), true)
    assert.equal(isValidISODate('2026-03-11'), true)
    assert.equal(assertIsoDate(undefined), '')
    assert.equal(assertIsoDate('2026-03-11'), '2026-03-11')
  })

  it('rejects non-dates and impossible calendar days', () => {
    assert.equal(isValidISODate('not-a-date'), false)
    assert.equal(isValidISODate('2026-02-30'), false)
    assert.throws(() => assertIsoDate('2026-02-30'), /yyyy-MM-dd/)
    assert.throws(() => taskSchema.parse({ ...maintained, startDateISO: '2026-02-30' }))
  })
})
