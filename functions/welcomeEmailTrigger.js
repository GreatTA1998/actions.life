const postmark = require('postmark')
const admin = require('firebase-admin')
const { getFirestore, FieldValue } = require('firebase-admin/firestore')
const { defineString, defineBoolean } = require('firebase-functions/params')
const { onDocumentWritten } = require('firebase-functions/v2/firestore')
const {
  MARKER_FIELD,
  shouldSendWelcomeEmail,
  handleUserWrite,
  normalizeEmail
} = require('./welcomeEmail')

const POSTMARK_API_KEY = defineString('POSTMARK_API_KEY')
// Default false so a functions deploy does not start emailing until this is set.
const WELCOME_EMAIL_ENABLED = defineBoolean('WELCOME_EMAIL_ENABLED', { default: false })
const FIRESTORE_DATABASE = 'schema-compliant'

function getDb () {
  return getFirestore(admin.app(), FIRESTORE_DATABASE)
}

async function claim (uid, before) {
  const db = getDb()
  const ref = db.doc(`users/${uid}`)
  return db.runTransaction(async (transaction) => {
    const snap = await transaction.get(ref)
    if (!snap.exists) return null
    const after = snap.data() || {}
    if (!shouldSendWelcomeEmail(before, after)) return null
    transaction.update(ref, { [MARKER_FIELD]: FieldValue.serverTimestamp() })
    return normalizeEmail(after.email)
  })
}

async function releaseClaim (uid) {
  const db = getDb()
  await db.doc(`users/${uid}`).update({
    [MARKER_FIELD]: FieldValue.delete()
  })
}

exports.sendWelcomeEmail = onDocumentWritten(
  {
    document: 'users/{uid}',
    database: FIRESTORE_DATABASE,
    region: 'asia-northeast1',
    retry: true
  },
  async (event) => {
    const before = event.data && event.data.before && event.data.before.exists
      ? event.data.before.data()
      : null
    const after = event.data && event.data.after && event.data.after.exists
      ? event.data.after.data()
      : null

    return handleUserWrite(
      { before, after, uid: event.params.uid },
      {
        enabled: WELCOME_EMAIL_ENABLED.value(),
        getApiKey: () => POSTMARK_API_KEY.value(),
        claim,
        releaseClaim,
        sendEmail: (payload) => {
          const client = new postmark.ServerClient(POSTMARK_API_KEY.value())
          return client.sendEmail(payload)
        }
      }
    )
  }
)
