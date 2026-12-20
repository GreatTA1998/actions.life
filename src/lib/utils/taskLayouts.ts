import { DateTime } from 'luxon'

const PIXELS_PER_DAY = 0.4

export type LayoutTask = {
  id: string
  orderValue: number
  startDateISO: string
}

// How a task lays out its children: their order, the fields implied by placing
// a task at an index (none keeps its existing date), and the gap below each child.
export type TaskLayout = {
  sort: (children: LayoutTask[]) => LayoutTask[]
  overridesAt: (tasks: LayoutTask[], index: number) => Partial<{ startDateISO: string, startTime: string }>
  marginBelow: (tasks: LayoutTask[], index: number) => number
}

export const listLayout: TaskLayout = {
  sort: (children) => children,
  overridesAt: () => ({}),
  marginBelow: () => 0
}

export const timelineLayout: TaskLayout = {
  sort: (children) => children.toSorted(chronologically),
  overridesAt: (tasks, index) => ({ startDateISO: dateAt(tasks, index), startTime: '' }),
  marginBelow
}

// The browser's layout engine positions the timeline line and today dot against each checkbox,
// so they stay exact however tall a row is (notes, subtasks, dropzones).
export function anchorName (task: LayoutTask) {
  return `--timeline-checkbox-${task.id}`
}

export function daysBetween (fromISO: string, toISO: string) {
  return DateTime.fromISO(toISO).diff(DateTime.fromISO(fromISO), 'days').days
}

function chronologically (a: LayoutTask, b: LayoutTask) {
  if (Boolean(a.startDateISO) !== Boolean(b.startDateISO)) {
    return a.startDateISO ? -1 : 1
  }
  return a.startDateISO.localeCompare(b.startDateISO) || (a.orderValue - b.orderValue)
}

function shiftDays (iso: string, days: number) {
  return DateTime.fromISO(iso).plus({ days }).toFormat('yyyy-MM-dd')
}

function dateAt (tasks: LayoutTask[], index: number) {
  const previous = tasks[index - 1]
  const next = tasks[index]
  const previousDate = previous ? previous.startDateISO : ''
  const nextDate = next ? next.startDateISO : ''

  if (nextDate) {
    const dayBeforeNext = shiftDays(nextDate, -1)
    return previousDate > dayBeforeNext ? previousDate : dayBeforeNext
  }
  if (!next && previousDate) return shiftDays(previousDate, 1)
  return ''
}

function marginBelow (tasks: LayoutTask[], index: number) {
  const current = tasks[index]
  const next = tasks[index + 1]
  if (!next || !next.startDateISO) return 0
  return Math.max(0, daysBetween(current.startDateISO, next.startDateISO)) * PIXELS_PER_DAY
}
