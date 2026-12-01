import { firestore } from './firebase.js'

// One interface over Firestore (production) and an in-memory map (local runs
// without FIREBASE_SERVICE_ACCOUNT), so the tool logic in tasks.js has no
// storage branches. Every method is scoped to one user's tasks.
//
// getUser(uid)                  user doc, or throws when there is no account
// getTask(uid, id)              one task, or throws 'Task not found'
// findTasks(uid, query)         a superset of tasks matching { onList, startDate, endDate };
//                               tasks.js applies the exact filter afterwards
// hasChild(uid, id)             whether any task has parentID === id
// listRootOrderValues(uid)      orderValue of every root task on the list
// insertTask(uid, task)
// patchTask(uid, id, changes)
// removeTask(uid, id)

const NO_ACCOUNT = 'No actions.life account for this login'

// Fields list_tasks returns. Firestore only sends these back (select), which
// keeps notes-heavy documents from inflating every read.
export const TASK_FIELDS = ['id', 'name', 'notes', 'isDone', 'onList', 'startDateISO', 'startTime', 'duration', 'parentID', 'orderValue', 'rootID', 'treeISOs']

export function taskStore () {
  const db = firestore()
  return db ? firestoreStore(db) : memoryStore
}

function withId (doc) {
  return { id: doc.id, ...doc.data() }
}

function firestoreStore (db) {
  const tasks = (uid) => db.collection(`users/${uid}/tasks`)
  const taskRef = (uid, id) => db.doc(`users/${uid}/tasks/${id}`)

  return {
    async getUser (uid) {
      const snap = await db.doc(`users/${uid}`).get()
      if (!snap.exists) throw new Error(NO_ACCOUNT)
      return snap.data()
    },

    async getTask (uid, id) {
      if (!id || id.includes('/')) throw new Error('Task not found')
      const snap = await taskRef(uid, id).get()
      if (!snap.exists) throw new Error('Task not found')
      return withId(snap)
    },

    // Uses only single-field indexes: equality on onList, or a range on
    // startDateISO. Combining both would need a composite index, so a date
    // query leaves onList to the in-memory filter.
    async findTasks (uid, { onList, startDate, endDate }) {
      let query = tasks(uid)
      if (startDate || endDate) {
        if (startDate) query = query.where('startDateISO', '>=', startDate)
        if (endDate) query = query.where('startDateISO', '<=', endDate)
      } else {
        query = query.where('onList', '==', onList ?? true)
      }
      const snap = await query.select(...TASK_FIELDS).get()
      return snap.docs.map(withId)
    },

    async hasChild (uid, id) {
      const snap = await tasks(uid).where('parentID', '==', id).limit(1).get()
      return !snap.empty
    },

    // Two equality filters are served by merging single-field indexes, so this
    // reads only the root list items, not the whole list.
    async listRootOrderValues (uid) {
      const snap = await tasks(uid)
        .where('parentID', '==', '')
        .where('onList', '==', true)
        .select('orderValue')
        .get()
      return snap.docs.map(doc => doc.get('orderValue'))
    },

    insertTask: (uid, task) => taskRef(uid, task.id).set(task),
    patchTask: (uid, id, changes) => taskRef(uid, id).update(changes),
    removeTask: (uid, id) => taskRef(uid, id).delete()
  }
}

const memory = { users: new Map(), tasks: new Map() }

function taskMap (uid) {
  if (!memory.tasks.has(uid)) memory.tasks.set(uid, new Map())
  return memory.tasks.get(uid)
}

const memoryStore = {
  async getUser (uid) {
    if (!memory.users.has(uid)) memory.users.set(uid, { simpleMode: false, maxOrderValue: 10 })
    return memory.users.get(uid)
  },

  async getTask (uid, id) {
    const task = taskMap(uid).get(id)
    if (!task) throw new Error('Task not found')
    return { ...task }
  },

  async findTasks (uid) {
    return [...taskMap(uid).values()]
  },

  async hasChild (uid, id) {
    return [...taskMap(uid).values()].some(task => task.parentID === id)
  },

  async listRootOrderValues (uid) {
    return [...taskMap(uid).values()]
      .filter(task => task.parentID === '' && task.onList === true)
      .map(task => task.orderValue)
  },

  async insertTask (uid, task) {
    taskMap(uid).set(task.id, task)
  },

  async patchTask (uid, id, changes) {
    const task = taskMap(uid).get(id)
    if (!task) throw new Error('Task not found')
    Object.assign(task, changes)
  },

  async removeTask (uid, id) {
    taskMap(uid).delete(id)
  }
}
