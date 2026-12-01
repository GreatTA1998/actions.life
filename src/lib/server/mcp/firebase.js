import { initializeApp, cert, getApps } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'

// The client app uses the named database `schema-compliant` (src/lib/db/init.js),
// not `(default)`. Admin writes to the default database return 5 NOT_FOUND.
const FIRESTORE_DATABASE = 'schema-compliant'

let db

// FIREBASE_SERVICE_ACCOUNT is the service-account JSON. When it is unset this
// returns null: tasks and OAuth grants stay in memory and verifyIdToken is refused.
// The instance is cached for the life of the warm function.
export function firestore () {
  if (db) return db
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT
  if (!raw) return null
  if (!getApps().length) initializeApp({ credential: cert(JSON.parse(raw)) })
  db = getFirestore(getApps()[0], FIRESTORE_DATABASE)
  return db
}

export function adminAuth () {
  firestore()
  return getAuth()
}
