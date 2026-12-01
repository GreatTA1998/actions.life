const MARKER_FIELD = 'welcomeEmailSentAt'
const FROM_ADDRESS = 'elton@explanations.io'
const TUTORIAL_URL = 'https://youtu.be/SmrK_Ni918o?si=a25Cp_DMM52cLErT'
const SUBJECT = 'Welcome to actions.life'

const TEXT_BODY =
  "Hello!\n\n" +
  "Thanks for trying actions.life! It has a difficult learning curve, but it works because you can be confident that everything you want to do can be found on that one page, whether it's a small chore or a long-term project.\n\n" +
  "I've fully relied on it since 2024, so everything is hopefully well-tested and honed.\n\n" +
  `Here's the long tutorial (5 minutes) if you ever want it: ${TUTORIAL_URL}\n\n` +
  "And you can always just email me if you're having difficulties using the app!\n\n" +
  'Elton'

const HTML_BODY =
  '<p>Hello!</p>\n' +
  "<p>Thanks for trying actions.life! It has a difficult learning curve, but it works because you can be confident that everything you want to do can be found on that one page, whether it's a small chore or a long-term project.</p>\n" +
  "<p>I've fully relied on it since 2024, so everything is hopefully well-tested and honed.</p>\n" +
  `<p>Here's the long tutorial (5 minutes) if you ever want it: <a href="${TUTORIAL_URL}">${TUTORIAL_URL}</a></p>\n` +
  "<p>And you can always just email me if you're having difficulties using the app!</p>\n" +
  '<p>Elton</p>'

function normalizeEmail (value) {
  return typeof value === 'string' ? value.trim() : ''
}

// Only first conversion: email goes from empty/missing to a real address,
// and no sent marker is present. Existing accounts already have an email,
// so later logins and settings writes do not send.
function shouldSendWelcomeEmail (before, after) {
  if (!after) return false
  if (after[MARKER_FIELD]) return false
  const newEmail = normalizeEmail(after.email)
  if (!newEmail) return false
  if (normalizeEmail(before && before.email)) return false
  return true
}

function welcomeEmailContent () {
  return {
    subject: SUBJECT,
    textBody: TEXT_BODY,
    htmlBody: HTML_BODY,
    from: FROM_ADDRESS,
    replyTo: FROM_ADDRESS,
    messageStream: 'outbound',
    tutorialUrl: TUTORIAL_URL
  }
}

function postmarkPayload (to) {
  const content = welcomeEmailContent()
  return {
    From: content.from,
    To: to,
    ReplyTo: content.replyTo,
    Subject: content.subject,
    HtmlBody: content.htmlBody,
    TextBody: content.textBody,
    MessageStream: content.messageStream
  }
}

// deps: { enabled, getApiKey, claim(uid, before), releaseClaim(uid), sendEmail(payload) }
async function handleUserWrite ({ before, after, uid }, deps) {
  if (!deps.enabled) return { status: 'disabled' }
  if (!shouldSendWelcomeEmail(before, after)) return { status: 'skipped' }
  if (!deps.getApiKey()) return { status: 'unconfigured' }

  const email = await deps.claim(uid, before)
  if (!email) return { status: 'skipped' }

  try {
    await deps.sendEmail(postmarkPayload(email))
    return { status: 'sent', to: email }
  } catch (err) {
    await deps.releaseClaim(uid)
    throw err
  }
}

module.exports = {
  MARKER_FIELD,
  FROM_ADDRESS,
  TUTORIAL_URL,
  shouldSendWelcomeEmail,
  welcomeEmailContent,
  postmarkPayload,
  handleUserWrite,
  normalizeEmail
}
