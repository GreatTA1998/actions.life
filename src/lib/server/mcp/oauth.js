import { randomBytes } from 'node:crypto'
import { firestore, adminAuth } from './firebase.js'
import { ACCESS_S, signAccessToken, pkceMatches } from './tokens.js'

const CODE_MS = 5 * 60 * 1000
const REFRESH_MS = 30 * 24 * 60 * 60 * 1000
const CODES = 'agentOauthCodes'
const REFRESH_TOKENS = 'agentRefreshTokens'
const OAUTH_ERRORS = new Set(['invalid_request', 'access_denied', 'server_error', 'invalid_grant', 'unsupported_grant_type'])

function oauthError (code, message) {
  const error = new Error(message)
  error.code = code
  return error
}

export function protectedResource (origin) {
  return {
    resource: `${origin}/mcp`,
    authorization_servers: [origin],
    scopes_supported: ['tasks'],
    bearer_methods_supported: ['header']
  }
}

export function authorizationServer (origin) {
  return {
    issuer: origin,
    authorization_endpoint: `${origin}/oauth/authorize`,
    token_endpoint: `${origin}/oauth/token`,
    response_types_supported: ['code'],
    grant_types_supported: ['authorization_code', 'refresh_token'],
    code_challenge_methods_supported: ['S256'],
    token_endpoint_auth_methods_supported: ['none'],
    client_id_metadata_document_supported: true,
    scopes_supported: ['tasks', 'offline_access']
  }
}

// --- Client ID metadata documents ---

function publicClientId (clientId) {
  let url
  try { url = new URL(clientId) } catch { throw oauthError('invalid_request', 'client_id must be a URL') }
  if (url.protocol !== 'https:') throw oauthError('invalid_request', 'client_id must be an https URL')
  if (/^(localhost|127\.|10\.|192\.168\.|169\.254\.|0\.)/.test(url.hostname) || url.hostname.endsWith('.local')) {
    throw oauthError('invalid_request', 'client_id host is not public')
  }
  return clientId
}

function loopback (hostname) {
  return hostname === 'localhost' || hostname === '127.0.0.1'
}

function redirectAllowed (redirectUri, redirectUris) {
  let requested
  try { requested = new URL(redirectUri) } catch { return false }
  return (redirectUris || []).some(registered => {
    const allowed = new URL(registered)
    if (loopback(requested.hostname) && requested.hostname === allowed.hostname) {
      return requested.protocol === allowed.protocol && requested.pathname === allowed.pathname
    }
    return requested.href === allowed.href
  })
}

async function clientMetadata (clientId) {
  publicClientId(clientId)
  const response = await fetch(clientId, { redirect: 'error', signal: AbortSignal.timeout(5000) })
  if (!response.ok) throw oauthError('invalid_request', 'Client metadata was not available')
  const document = await response.json()
  if (document.client_id !== clientId) throw oauthError('invalid_request', 'client_id does not match its metadata')
  return document
}

// --- Single-use grants (authorization codes and refresh tokens) ---

// Reads and deletes in one transaction so a code or refresh token works once.
async function takeGrant (collection, id) {
  const db = firestore()
  if (!id || !db) return null
  const ref = db.collection(collection).doc(id)
  return db.runTransaction(async (tx) => {
    const snap = await tx.get(ref)
    if (!snap.exists) return null
    tx.delete(ref)
    return snap.data()
  })
}

async function issueTokens (uid) {
  const refreshToken = randomBytes(32).toString('base64url')
  await firestore().collection(REFRESH_TOKENS).doc(refreshToken).set({ uid, exp: Date.now() + REFRESH_MS })
  return { access_token: signAccessToken(uid), token_type: 'Bearer', expires_in: ACCESS_S, refresh_token: refreshToken }
}

// --- /oauth/authorize (Allow) ---

export async function approveConsent (fields) {
  if (String(fields.method || '').toUpperCase() !== 'S256' || !fields.challenge) {
    throw oauthError('invalid_request', 'PKCE S256 is required')
  }
  try {
    const document = await clientMetadata(fields.clientId)
    if (!redirectAllowed(fields.redirectUri, document.redirect_uris)) {
      throw oauthError('invalid_request', 'redirect_uri is not registered for this client')
    }
    if (!firestore()) throw oauthError('server_error', 'FIREBASE_SERVICE_ACCOUNT is not configured')
    const decoded = await adminAuth().verifyIdToken(fields.idToken)
    if (!decoded.email) throw oauthError('access_denied', 'A Google account email is required')
    const code = randomBytes(32).toString('base64url')
    await firestore().collection(CODES).doc(code).set({
      uid: decoded.uid,
      clientId: fields.clientId,
      redirectUri: fields.redirectUri,
      challenge: fields.challenge,
      exp: Date.now() + CODE_MS
    })
    const next = new URL(fields.redirectUri)
    next.searchParams.set('code', code)
    if (fields.state) next.searchParams.set('state', fields.state)
    return next.href
  } catch (error) {
    if (OAUTH_ERRORS.has(error.code)) throw error
    const code = error.code || error.errorInfo?.code || 'server_error'
    console.error('approveConsent failed', code, error.message)
    throw oauthError('server_error', `${code}: ${error.message}`)
  }
}

// --- /oauth/token ---

export async function exchangeToken (form) {
  const grant = form.get('grant_type')
  if (grant === 'refresh_token') return rotateRefresh(form.get('refresh_token'))
  if (grant !== 'authorization_code') throw oauthError('unsupported_grant_type', 'Unsupported grant_type')
  const row = await takeGrant(CODES, form.get('code'))
  if (!row || row.exp < Date.now()) throw oauthError('invalid_grant', 'Authorization code expired')
  if (row.clientId !== form.get('client_id') || row.redirectUri !== form.get('redirect_uri')) {
    throw oauthError('invalid_grant', 'Authorization code does not match this client')
  }
  if (!pkceMatches(form.get('code_verifier') || '', row.challenge)) throw oauthError('invalid_grant', 'PKCE verification failed')
  return issueTokens(row.uid)
}

async function rotateRefresh (refreshToken) {
  const row = await takeGrant(REFRESH_TOKENS, refreshToken)
  if (!row || row.exp < Date.now()) throw oauthError('invalid_grant', 'Refresh token expired')
  return issueTokens(row.uid)
}
