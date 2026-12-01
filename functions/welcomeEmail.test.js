const { describe, it } = require('node:test')
const assert = require('node:assert/strict')
const {
  MARKER_FIELD,
  FROM_ADDRESS,
  TUTORIAL_URL,
  shouldSendWelcomeEmail,
  welcomeEmailContent,
  handleUserWrite
} = require('./welcomeEmail')

describe('shouldSendWelcomeEmail', () => {
  it('sends when email is first set on an anonymous user doc', () => {
    assert.equal(
      shouldSendWelcomeEmail({ email: '', uid: 'u1' }, { email: 'new@example.com', uid: 'u1' }),
      true
    )
  })

  it('sends when a new user doc is created already with an email', () => {
    assert.equal(
      shouldSendWelcomeEmail(null, { email: 'new@example.com', uid: 'u1' }),
      true
    )
  })

  it('does not send on anonymous User.create with an empty email', () => {
    assert.equal(
      shouldSendWelcomeEmail(null, { email: '', uid: 'u1' }),
      false
    )
  })

  it('does not send to existing users who already have an email', () => {
    assert.equal(
      shouldSendWelcomeEmail(
        { email: 'old@example.com', uid: 'u1', maxOrderValue: 10 },
        { email: 'old@example.com', uid: 'u1', maxOrderValue: 11 }
      ),
      false
    )
  })

  it('does not send on a later login or write after the marker is stored', () => {
    assert.equal(
      shouldSendWelcomeEmail(
        { email: 'new@example.com', uid: 'u1' },
        { email: 'new@example.com', uid: 'u1', [MARKER_FIELD]: '2026-12-01T00:00:00.000Z' }
      ),
      false
    )
    assert.equal(
      shouldSendWelcomeEmail(
        { email: '', uid: 'u1' },
        { email: 'new@example.com', uid: 'u1', [MARKER_FIELD]: '2026-12-01T00:00:00.000Z' }
      ),
      false
    )
  })

  it('does not send when the document is deleted', () => {
    assert.equal(
      shouldSendWelcomeEmail({ email: 'new@example.com' }, null),
      false
    )
  })
})

describe('welcomeEmailContent', () => {
  it('uses the approved subject, body, tutorial link, and reply-to', () => {
    const content = welcomeEmailContent()
    assert.equal(content.subject, 'Welcome to actions.life')
    assert.equal(content.from, FROM_ADDRESS)
    assert.equal(content.replyTo, FROM_ADDRESS)
    assert.equal(
      content.textBody,
      "Hello!\n\n" +
      "Thanks for trying actions.life! It has a difficult learning curve, but it works because you can be confident that everything you want to do can be found on that one page, whether it's a small chore or a long-term project.\n\n" +
      "I've fully relied on it since 2024, so everything is hopefully well-tested and honed.\n\n" +
      `Here's the long tutorial (5 minutes) if you ever want it: ${TUTORIAL_URL}\n\n` +
      "And you can always just email me if you're having difficulties using the app!\n\n" +
      'Elton'
    )
    assert.match(content.htmlBody, /I've fully relied on it since 2024, so everything is hopefully well-tested and honed\./)
    assert.match(content.htmlBody, new RegExp(`<a href="${TUTORIAL_URL.replace(/[/?]/g, '\\$&')}">${TUTORIAL_URL.replace(/[/?]/g, '\\$&')}</a>`))
    assert.match(content.htmlBody, /Hello!/)
    assert.match(content.htmlBody, /Elton/)
  })
})

function memoryDeps (docs) {
  const sent = []
  const deps = {
    enabled: true,
    getApiKey: () => 'test-key',
    sent,
    docs,
    async claim (uid, before) {
      const after = docs[uid]
      if (!after) return null
      if (!shouldSendWelcomeEmail(before, after)) return null
      after[MARKER_FIELD] = 'claimed'
      return after.email.trim()
    },
    async releaseClaim (uid) {
      if (docs[uid]) delete docs[uid][MARKER_FIELD]
    },
    async sendEmail (payload) {
      sent.push(payload)
    }
  }
  return deps
}

describe('handleUserWrite', () => {
  it('sends once on first login and not on a second write', async () => {
    const uid = 'user-1'
    const docs = {
      [uid]: { uid, email: 'new@example.com' }
    }
    const deps = memoryDeps(docs)
    const before = { uid, email: '' }

    const first = await handleUserWrite(
      { before, after: { uid, email: 'new@example.com' }, uid },
      deps
    )
    assert.equal(first.status, 'sent')
    assert.equal(deps.sent.length, 1)
    assert.equal(deps.sent[0].To, 'new@example.com')
    assert.equal(deps.sent[0].Subject, 'Welcome to actions.life')
    assert.equal(deps.sent[0].From, FROM_ADDRESS)
    assert.equal(deps.sent[0].ReplyTo, FROM_ADDRESS)
    assert.equal(docs[uid][MARKER_FIELD], 'claimed')

    const second = await handleUserWrite(
      { before: docs[uid], after: { ...docs[uid] }, uid },
      deps
    )
    assert.equal(second.status, 'skipped')
    assert.equal(deps.sent.length, 1)
  })

  it('does not email an existing user who already has an account', async () => {
    const uid = 'existing'
    const doc = { uid, email: 'existing@example.com', maxOrderValue: 20 }
    const deps = memoryDeps({ [uid]: { ...doc } })
    const result = await handleUserWrite(
      { before: doc, after: { ...doc, calendarTheme: 'mutedEarth' }, uid },
      deps
    )
    assert.equal(result.status, 'skipped')
    assert.equal(deps.sent.length, 0)
    assert.equal(deps.docs[uid][MARKER_FIELD], undefined)
  })

  it('does not send when disabled or unconfigured', async () => {
    const uid = 'user-2'
    const before = { uid, email: '' }
    const after = { uid, email: 'new@example.com' }
    const disabled = memoryDeps({ [uid]: { ...after } })
    disabled.enabled = false
    assert.equal(
      (await handleUserWrite({ before, after, uid }, disabled)).status,
      'disabled'
    )
    assert.equal(disabled.sent.length, 0)

    const unconfigured = memoryDeps({ [uid]: { ...after } })
    unconfigured.getApiKey = () => ''
    assert.equal(
      (await handleUserWrite({ before, after, uid }, unconfigured)).status,
      'unconfigured'
    )
    assert.equal(unconfigured.sent.length, 0)
    assert.equal(unconfigured.docs[uid][MARKER_FIELD], undefined)
  })

  it('releases the marker if sending fails so a retry can try again', async () => {
    const uid = 'user-3'
    const before = { uid, email: '' }
    const after = { uid, email: 'new@example.com' }
    const deps = memoryDeps({ [uid]: { ...after } })
    deps.sendEmail = async () => {
      throw new Error('postmark down')
    }
    await assert.rejects(
      () => handleUserWrite({ before, after, uid }, deps),
      /postmark down/
    )
    assert.equal(deps.docs[uid][MARKER_FIELD], undefined)

    deps.sendEmail = async (payload) => { deps.sent.push(payload) }
    const retry = await handleUserWrite({ before, after, uid }, deps)
    assert.equal(retry.status, 'sent')
    assert.equal(deps.sent.length, 1)
  })
})
