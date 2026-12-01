import { createHash, createHmac, timingSafeEqual } from 'node:crypto'

// AGENT_TOKEN_SECRET signs access tokens. When it is unset, a dev constant is
// used only if FIREBASE_SERVICE_ACCOUNT is also unset, so local runs still work.
const LOCAL_TOKEN_SECRET = 'actions-life-local-agent'
export const ACCESS_S = 60 * 60

function tokenSecret () {
  if (process.env.AGENT_TOKEN_SECRET) return process.env.AGENT_TOKEN_SECRET
  if (!process.env.FIREBASE_SERVICE_ACCOUNT) return LOCAL_TOKEN_SECRET
  throw new Error('Set AGENT_TOKEN_SECRET')
}

function b64 (value) {
  return Buffer.from(JSON.stringify(value)).toString('base64url')
}

function hmac (body) {
  return createHmac('sha256', tokenSecret()).update(body).digest('base64url')
}

export function safeEqual (a, b) {
  const left = Buffer.from(a)
  const right = Buffer.from(b)
  return left.length === right.length && timingSafeEqual(left, right)
}

export function signAccessToken (uid) {
  const body = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ uid, exp: Math.floor(Date.now() / 1000) + ACCESS_S })}`
  return `${body}.${hmac(body)}`
}

export function verifyAccessToken (token) {
  const [header, payload, signature] = token.split('.')
  if (!header || !payload || !signature) return null
  if (!safeEqual(signature, hmac(`${header}.${payload}`))) return null
  const claims = JSON.parse(Buffer.from(payload, 'base64url').toString())
  if (!claims.uid || claims.exp < Math.floor(Date.now() / 1000)) return null
  return claims.uid
}

// Returns the uid from `Authorization: Bearer <token>`, or null.
export function uidFrom (request) {
  const header = request.headers.get('authorization') || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : ''
  if (!token) return null
  try { return verifyAccessToken(token) } catch { return null }
}

export function pkceMatches (verifier, challenge) {
  return safeEqual(createHash('sha256').update(verifier).digest('base64url'), challenge)
}
