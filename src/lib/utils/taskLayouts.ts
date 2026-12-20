import { DateTime } from 'luxon'

const PIXELS_PER_DAY = 0.4

export type LayoutTask = {
  id: string
  orderValue: number
  startDateISO: string
}

// How a task lays out its children: their order, the field changes a drop at an
// index applies (none keeps the dropped task's date), and the gap drawn below each child.
export type TaskLayout = {
  sortChildren: (children: LayoutTask[]) => LayoutTask[]
  dropChanges: (siblings: LayoutTask[], index: number) => Partial<{ startDateISO: string, startTime: string }>
  marginBelow: (siblings: LayoutTask[], index: number) => number
}

export const listLayout: TaskLayout = {
  sortChildren: (children) => children,
  dropChanges: () => ({}),
  marginBelow: () => 0
}

export const timelineLayout: TaskLayout = {
  sortChildren: (children) => children.toSorted(chronologically),
  dropChanges: (siblings, index) => ({ startDateISO: dateForDrop(siblings, index), startTime: '' }),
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
  if (a.startDateISO && b.startDateISO) return a.startDateISO.localeCompare(b.startDateISO) || (a.orderValue - b.orderValue)
  else if (a.startDateISO) return -1
  else if (b.startDateISO) return 1
  else return a.orderValue - b.orderValue
}

function shiftDays (iso: string, days: number) {
  return DateTime.fromISO(iso).plus({ days }).toFormat('yyyy-MM-dd')
}

function dateForDrop (siblings: LayoutTask[], index: number) {
  const previous = siblings[index - 1]
  const next = siblings[index]
  if (next) {
    if (!next.startDateISO) return ''
    const beforeNext = shiftDays(next.startDateISO, -1)
    if (previous?.startDateISO && previous.startDateISO > beforeNext) return previous.startDateISO
    return beforeNext
  }
  const last = siblings.at(-1)
  if (last?.startDateISO) return shiftDays(last.startDateISO, 1)
  return ''
}

function marginBelow (siblings: LayoutTask[], index: number) {
  const next = siblings[index + 1]
  if (!next?.startDateISO) return 0
  return Math.max(0, daysBetween(siblings[index].startDateISO, next.startDateISO)) * PIXELS_PER_DAY
}
