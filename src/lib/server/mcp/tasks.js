import { z } from 'zod'
import { taskStore, TASK_FIELDS } from './store.js'

// The four MCP tools. Storage is behind taskStore(); this file only holds the
// rules that mirror the app (simple mode, treeISOs, root-only date changes).

export const taskFields = z.object({
  name: z.string().optional(),
  notes: z.string().optional(),
  duration: z.number().optional(),
  startDateISO: z.string().optional(),
  startTime: z.string().optional(),
  timeZone: z.string().optional(),
  onList: z.boolean().optional(),
  isDone: z.boolean().optional(),
  parentID: z.string().optional()
})

const EDITABLE = ['name', 'notes', 'isDone', 'onList', 'startTime', 'duration', 'startDateISO', 'timeZone']

function present (task) {
  return Object.fromEntries(TASK_FIELDS.map(key => [key, task[key]]))
}

function isoDate (value) {
  if (value == null || value === '') return ''
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(new Date(value).getTime())) {
    throw new Error('startDateISO must be yyyy-MM-dd')
  }
  return value
}

function randomID () {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  let id = ''
  for (let i = 0; i < 20; i++) id += chars[Math.floor(Math.random() * chars.length)]
  return id
}

// Awaits independent reads together, but surfaces errors in argument order so
// the message a caller sees does not depend on which read finished first.
async function both (first, second) {
  const [a, b] = await Promise.allSettled([first, second])
  if (a.status === 'rejected') throw a.reason
  if (b.status === 'rejected') throw b.reason
  return [a.value, b.value]
}

// The list sorts orderValue ascending. Same rule as dropping at index 0 in
// DragDropContext.computeOrderValue (first / 1.1, or 1 on an empty list),
// plus a fallback for a first value <= 0, where dividing would not go lower.
export function topOrderValue (orderValues) {
  const numbers = orderValues.filter(value => typeof value === 'number' && Number.isFinite(value))
  if (!numbers.length) return 1
  const first = Math.min(...numbers)
  return first > 0 ? first / 1.1 : first - 1
}

export async function listTasks (uid, args) {
  const tasks = await taskStore().findTasks(uid, args)
  return tasks.filter(task => {
    if (args.onList != null && task.onList !== args.onList) return false
    if (args.startDate && !(task.startDateISO >= args.startDate)) return false
    if (args.endDate && !(task.startDateISO <= args.endDate)) return false
    if (args.onList == null && !args.startDate && !args.endDate && !task.onList) return false
    return true
  }).map(present)
}

// New tasks go to the top of the list. That needs no write to the user doc:
// maxOrderValue only tracks the bottom, which this does not move.
export async function createTask (uid, input) {
  if (input.parentID) throw new Error('Only root tasks can be created')
  const startDateISO = isoDate(input.startDateISO)
  const store = taskStore()
  const [user, rootOrderValues] = await both(store.getUser(uid), store.listRootOrderValues(uid))
  const id = randomID()
  const task = {
    name: input.name ?? '',
    duration: input.duration ?? 30,
    startTime: input.startTime ?? '',
    timeZone: input.timeZone || 'UTC',
    startDateISO,
    notes: input.notes ?? '',
    isDone: input.isDone ?? false,
    onList: user.simpleMode && startDateISO ? false : (input.onList ?? true),
    id,
    parentID: '',
    iconURL: '',
    templateID: '',
    imageDownloadURL: '',
    imageFullPath: '',
    childrenLayout: 'normal',
    photoLayout: 'split-view',
    isCollapsed: false,
    tagIDs: [],
    orderValue: topOrderValue(rootOrderValues),
    treeISOs: startDateISO ? [startDateISO] : [],
    rootID: id
  }
  await store.insertTask(uid, task)
  return present(task)
}

export async function updateTask (uid, input) {
  if (input.parentID) throw new Error('Changing parent is not supported')
  const store = taskStore()
  const [task, user] = await both(store.getTask(uid, input.id), store.getUser(uid))
  const changes = {}
  for (const key of EDITABLE) {
    if (input[key] !== undefined) changes[key] = input[key]
  }
  if (changes.startDateISO !== undefined) changes.startDateISO = isoDate(changes.startDateISO)
  if (user.simpleMode) {
    if (changes.startDateISO) changes.onList = false
    else if (changes.onList) {
      changes.startDateISO = ''
      changes.startTime = ''
    }
  }
  if (changes.startDateISO !== undefined && changes.startDateISO !== task.startDateISO) {
    if (task.parentID || await store.hasChild(uid, task.id)) {
      throw new Error('Date changes are only allowed on a root task with no children')
    }
    changes.treeISOs = changes.startDateISO ? [changes.startDateISO] : []
  }
  if (Object.keys(changes).length) await store.patchTask(uid, task.id, changes)
  return present({ ...task, ...changes })
}

export async function deleteTask (uid, { id }) {
  const store = taskStore()
  const [task, childExists] = await both(store.getTask(uid, id), store.hasChild(uid, id))
  if (childExists) throw new Error('Only tasks with no children can be deleted')
  if (task.parentID && task.startDateISO) {
    throw new Error('A dated subtask has to be deleted in the app so the calendar dates stay correct')
  }
  await store.removeTask(uid, id)
  return { id, deleted: true }
}
