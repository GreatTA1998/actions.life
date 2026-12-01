const postmark = require('postmark')
const admin = require('firebase-admin')
const { defineString, defineBoolean } = require('firebase-functions/params')
const { onCall } = require('firebase-functions/v2/https')
const { onDocumentWritten } = require('firebase-functions/v2/firestore')
const { getFirestore, FieldValue } = require('firebase-admin/firestore')

const POSTMARK_API_KEY = defineString('POSTMARK_API_KEY')
const WELCOME_EMAIL_ENABLED = defineBoolean('WELCOME_EMAIL_ENABLED', { default: false })
const FROM = 'elton@explanations.io'
const TUTORIAL = 'https://youtu.be/SmrK_Ni918o?si=a25Cp_DMM52cLErT'
const TEXT = "Hello!\n\nThanks for trying actions.life! It has a difficult learning curve, but it works because you can be confident that everything you want to do can be found on that one page, whether it's a small chore or a long-term project.\n\nHere's the long tutorial (5 minutes) if you ever want it: " + TUTORIAL + "\n\nAnd you can always just email me if you're having difficulties using the app!\n\nElton"
const HTML = "<p>Hello!</p>\n<p>Thanks for trying actions.life! It has a difficult learning curve, but it works because you can be confident that everything you want to do can be found on that one page, whether it's a small chore or a long-term project.</p>\n<p>Here's the long tutorial (5 minutes) if you ever want it: <a href=\"" + TUTORIAL + "\">" + TUTORIAL + "</a></p>\n<p>And you can always just email me if you're having difficulties using the app!</p>\n<p>Elton</p>"

exports.sendEmail = onCall(async (request) => {
  var client = new postmark.ServerClient(
    POSTMARK_API_KEY.value()
  )

  const { toWho, subject, content } = request.data
 
  const result = await client.sendEmail({
    "From": FROM,
    "To": toWho,
    "Subject": subject,
    "HtmlBody": content,
    "TextBody": content,
    "MessageStream": "outbound"
  })

  return { success: true, result }
})

// First Google conversion only: email goes from empty to set. Existing
// accounts already have an email, so later writes do not send. Off until
// WELCOME_EMAIL_ENABLED is true.
exports.sendWelcomeEmail = onDocumentWritten({
  document: 'users/{uid}',
  database: 'schema-compliant',
  region: 'asia-northeast1',
  retry: true
}, async (event) => {
  if (!WELCOME_EMAIL_ENABLED.value()) return
  const before = event.data?.before?.exists ? event.data.before.data() : {}
  const after = event.data?.after?.exists ? event.data.after.data() : {}
  const email = typeof after.email === 'string' ? after.email.trim() : ''
  const previous = typeof before.email === 'string' ? before.email.trim() : ''
  if (!email || previous || after.welcomeEmailSentAt) return

  const db = getFirestore(admin.app(), 'schema-compliant')
  const ref = db.doc('users/' + event.params.uid)
  const claimed = await db.runTransaction(async (t) => {
    const data = (await t.get(ref)).data() || {}
    const to = typeof data.email === 'string' ? data.email.trim() : ''
    if (!to || data.welcomeEmailSentAt) return null
    t.update(ref, { welcomeEmailSentAt: FieldValue.serverTimestamp() })
    return to
  })
  if (!claimed) return

  try {
    await new postmark.ServerClient(POSTMARK_API_KEY.value()).sendEmail({
      From: FROM,
      To: claimed,
      ReplyTo: FROM,
      Subject: 'Welcome to actions.life',
      HtmlBody: HTML,
      TextBody: TEXT,
      MessageStream: 'outbound'
    })
  } catch (err) {
    await ref.update({ welcomeEmailSentAt: FieldValue.delete() })
    throw err
  }
})
