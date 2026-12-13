import { z } from 'zod'

/** Empty ok; else yyyy-MM-dd that round-trips through Date (rejects 2026-02-30). */
export function isValidISODate (dateStr: string) {
  if (dateStr === '') return true
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false
  const date = new Date(dateStr)
  return !isNaN(date.getTime()) && date.toISOString().slice(0, 10) === dateStr
}

export function assertIsoDate (value?: string) {
  const date = value || ''
  if (!isValidISODate(date)) throw new Error('startDateISO must be yyyy-MM-dd')
  return date
}

/** Tool input zone, else user.timeZone, else UTC — never server Intl. */
export function mcpDefaultTimeZone (inputTimeZone?: string, userTimeZone?: string) {
  return inputTimeZone || userTimeZone || 'UTC'
}

// timeZone default is eager at module load (same as prior Task.js).
export const taskSchema = z.object({
  name: z.string().default(''),
  duration: z.number().default(30),
  parentID: z.string().default(''),
  startTime: z.string().default(''),
  startDateISO: z.string().default('').refine(isValidISODate, {
    message: 'startDateISO is not in proper yyyy-MM-dd format'
  }),
  iconURL: z.string().default(''),
  timeZone: z.string().default(Intl.DateTimeFormat().resolvedOptions().timeZone),
  notes: z.string().default(''),
  templateID: z.string().default(''),
  isDone: z.boolean().default(false),
  imageDownloadURL: z.string().default(''),
  imageFullPath: z.string().default(''),
  childrenLayout: z.string().default('normal'),
  photoLayout: z.string().default('split-view'),
  isCollapsed: z.boolean().default(false),
  tagIDs: z.array(z.string()).default([]),
  onList: z.boolean(),
  orderValue: z.number(),
  dayHeaderOrderValue: z.number().optional(),
  treeISOs: z.array(z.string()),
  rootID: z.string()
})

export const mcpTaskFields = taskSchema.pick({
  name: true, notes: true, duration: true, startDateISO: true, startTime: true,
  timeZone: true, onList: true, isDone: true, parentID: true
}).partial()

export const MCP_TASK_FIELDS = [
  'id', 'name', 'notes', 'isDone', 'onList', 'startDateISO', 'startTime',
  'duration', 'timeZone', 'parentID', 'orderValue', 'rootID', 'treeISOs'
]
