import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { initializeApp, cert, getApps } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore, type Query } from 'firebase-admin/firestore'
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js'
import { z } from 'zod'
import {
  assertIsoDate,
  mcpDefaultTimeZone,
  mcpTaskFields,
  MCP_TASK_FIELDS,
  taskSchema
} from '$lib/db/models/taskSchema.ts'
import { fetchPublicHttps, PublicHttpsError } from './public-https.ts'

type McpTaskInput = z.infer<typeof mcpTaskFields>

// FIREBASE_SERVICE_ACCOUNT is the service-account JSON; AGENT_TOKEN_SECRET signs
// access tokens. Both are required. For local runs, point FIRESTORE_EMULATOR_HOST
// at the Firestore emulator.
const CODE_MS = 5 * 60 * 1000
const REFRESH_MS = 30 * 24 * 60 * 60 * 1000
const ACCESS_S = 60 * 60

// The client app uses the named database `schema-compliant` (src/lib/db/init.js),
// not `(default)`. Admin writes to the default database return 5 NOT_FOUND.
const FIRESTORE_DATABASE = 'schema-compliant'

function firestore () {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT
  if (!raw) throw new OAuthError('server_error', 'FIREBASE_SERVICE_ACCOUNT is not configured')
  if (!getApps().length) initializeApp({ credential: cert(JSON.parse(raw)) })
  return getFirestore(getApps()[0], FIRESTORE_DATABASE)
}

function tokenSecret () {
  if (!process.env.AGENT_TOKEN_SECRET) throw new Error('Set AGENT_TOKEN_SECRET')
  return process.env.AGENT_TOKEN_SECRET
}

// 'access_denied' too: approveConsent throws it when the Google account has no email.
export type OAuthErrorCode = 'invalid_request' | 'invalid_grant' | 'unsupported_grant_type' | 'access_denied' | 'server_error'

export class OAuthError extends Error {
  code: OAuthErrorCode
  status: number
  constructor (code: OAuthErrorCode, message: string) {
    super(message)
    this.code = code
    this.status = code === 'server_error' ? 500 : 400
  }
}

export function formString (form: FormData, key: string) {
  const v = form.get(key)
  return typeof v === 'string' ? v : ''
}

function b64 (value: unknown) {
  return Buffer.from(JSON.stringify(value)).toString('base64url')
}

function signAccessToken (uid: string) {
  const body = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ uid, exp: Math.floor(Date.now() / 1000) + ACCESS_S })}`
  return `${body}.${createHmac('sha256', tokenSecret()).update(body).digest('base64url')}`
}

function sameString (a: string, b: string) {
  const left = Buffer.from(a)
  const right = Buffer.from(b)
  return left.length === right.length && timingSafeEqual(left, right)
}

function verifyAccessToken (token: string) {
  const [header, payload, signature] = token.split('.')
  if (!header || !payload || !signature) return null
  const expected = createHmac('sha256', tokenSecret()).update(`${header}.${payload}`).digest('base64url')
  if (!sameString(signature, expected)) return null
  const claims = JSON.parse(Buffer.from(payload, 'base64url').toString())
  if (!claims.uid || claims.exp < Math.floor(Date.now() / 1000)) return null
  return claims.uid
}

export function protectedResource (origin: string) {
  return {
    resource: `${origin}/mcp`,
    authorization_servers: [origin],
    scopes_supported: ['tasks'],
    bearer_methods_supported: ['header']
  }
}

export function authorizationServer (origin: string) {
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

function uidFrom (request: Request) {
  const header = request.headers.get('authorization') || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : ''
  if (!token) return null
  try { return verifyAccessToken(token) } catch { return null }
}

function unauthorized (origin: string) {
  return Response.json({ error: 'invalid_token', error_description: 'Authentication required' }, {
    status: 401,
    headers: { 'WWW-Authenticate': `Bearer error="invalid_token", error_description="Authentication required", resource_metadata="${origin}/.well-known/oauth-protected-resource/mcp", scope="tasks"` }
  })
}

// POST only. src/routes/mcp/+server.js exports no GET, so SvelteKit answers it
// with 405 instead of a stateless SSE stream that would hang until the timeout.
export async function handleMcp (request: Request) {
  let body
  try { body = await request.json() }
  catch { return Response.json({ error: 'invalid_request' }, { status: 400 }) }
  const uid = uidFrom(request)
  const messages = Array.isArray(body) ? body : [body]
  if (messages.some(message => message?.method === 'tools/call') && !uid) {
    return unauthorized(new URL(request.url).origin)
  }
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true })
  await buildServer(uid).connect(transport)
  return transport.handleRequest(request, { parsedBody: body })
}

function buildServer (uid: string | null) {
  const mcp = new McpServer({ name: 'actions-life', version: '1.0.0' })
  const bind = <T>(run: (uid: string, args: T) => Promise<unknown>) => async (args: T) => {
    try {
      if (!uid) throw new Error('Authentication required')
      return { content: [{ type: 'text' as const, text: JSON.stringify(await run(uid, args)) }] }
    } catch (error) {
      return { isError: true, content: [{ type: 'text' as const, text: error instanceof Error ? error.message : String(error) }] }
    }
  }
  mcp.registerTool('list_tasks', {
    description: 'List tasks. With no filters, returns the open (not done) tasks on the list; onList: true also returns done ones. startDate and endDate are yyyy-MM-dd.',
    inputSchema: { onList: z.boolean().optional(), startDate: z.string().optional(), endDate: z.string().optional() }
  }, bind(listTasks))
  mcp.registerTool('create_task', {
    description: 'Create a root task (no parent) at the top of the list. Scheduling in simple mode takes it off the list.',
    inputSchema: mcpTaskFields
  }, bind(createTask))
  mcp.registerTool('update_task', {
    description: 'Update a task by id. A date change is only allowed on a root task with no children. simpleMode matches the app.',
    inputSchema: { id: z.string(), ...mcpTaskFields.shape }
  }, bind(updateTask))
  mcp.registerTool('delete_task', {
    description: 'Delete one task by id. Refuses when it has children or is a dated subtask.',
    inputSchema: { id: z.string() }
  }, bind(deleteTask))
  return mcp
}

function tasks (uid: string) {
  return firestore().collection(`users/${uid}/tasks`)
}

async function loadUser (uid: string) {
  const snap = await firestore().doc(`users/${uid}`).get()
  if (!snap.exists) throw new Error('No actions.life account for this login')
  return snap.data() ?? {}
}

async function getTask (uid: string, id: string): Promise<Record<string, unknown> & { id: string }> {
  const snap = await tasks(uid).doc(id).get()
  const data = snap.data()
  if (!data) throw new Error('Task not found')
  return { id: snap.id, ...data }
}

async function hasChild (uid: string, id: string) {
  return !(await tasks(uid).where('parentID', '==', id).limit(1).get()).empty
}

function present (task: Record<string, unknown>) {
  return Object.fromEntries(MCP_TASK_FIELDS.map(key => [key, task[key]]))
}

// Single-field indexes only: equality on onList, or a range on startDateISO.
// Both together would need a composite index, so onList is then filtered here.
async function listTasks (uid: string, { onList, startDate, endDate }: { onList?: boolean, startDate?: string, endDate?: string }) {
  let query: Query = tasks(uid)
  if (startDate) query = query.where('startDateISO', '>=', startDate)
  if (endDate) query = query.where('startDateISO', '<=', endDate)
  if (!startDate && !endDate) query = query.where('onList', '==', onList ?? true)
  const snap = await query.select(...MCP_TASK_FIELDS).get()
  const openOnly = onList == null && !startDate && !endDate
  return snap.docs.map(doc => present({ id: doc.id, ...doc.data() }))
    .filter(task => (onList == null || task.onList === onList) && !(openOnly && task.isDone))
}

// On top of the list, by the same rule as dropping at index 0 in
// DragDropContext.computeOrderValue. The bottom (maxOrderValue) does not move.
async function createTask (uid: string, input: McpTaskInput) {
  if (input.parentID) throw new Error('Only root tasks can be created')
  const startDateISO = assertIsoDate(input.startDateISO)
  const [user, roots] = await Promise.all([
    loadUser(uid),
    tasks(uid).where('parentID', '==', '').where('onList', '==', true).select('orderValue').get()
  ])
  const first = Math.min(...roots.docs.map(doc => doc.get('orderValue')).filter(Number.isFinite))
  const ref = tasks(uid).doc()
  const task = {
    ...taskSchema.parse({
      ...input,
      parentID: '',
      startDateISO,
      timeZone: mcpDefaultTimeZone(input.timeZone, user.timeZone),
      onList: user.simpleMode && startDateISO ? false : (input.onList ?? true),
      orderValue: first === Infinity ? 1 : first > 0 ? first / 1.1 : first - 1,
      treeISOs: startDateISO ? [startDateISO] : [],
      rootID: ref.id
    }),
    id: ref.id
  }
  await ref.set(task)
  return present(task)
}

async function updateTask (uid: string, input: McpTaskInput & { id: string }) {
  if (input.parentID) throw new Error('Changing parent is not supported')
  const [task, user] = await Promise.all([getTask(uid, input.id), loadUser(uid)])
  const changes: McpTaskInput & { treeISOs?: string[] } = {}
  if (input.name !== undefined) changes.name = input.name
  if (input.notes !== undefined) changes.notes = input.notes
  if (input.isDone !== undefined) changes.isDone = input.isDone
  if (input.onList !== undefined) changes.onList = input.onList
  if (input.startTime !== undefined) changes.startTime = input.startTime
  if (input.duration !== undefined) changes.duration = input.duration
  if (input.startDateISO !== undefined) changes.startDateISO = input.startDateISO
  if (input.timeZone !== undefined) changes.timeZone = input.timeZone
  if (changes.startDateISO !== undefined) changes.startDateISO = assertIsoDate(changes.startDateISO)
  if (user.simpleMode) {
    if (changes.startDateISO) changes.onList = false
    else if (changes.onList) {
      changes.startDateISO = ''
      changes.startTime = ''
    }
  }
  if (changes.startDateISO !== undefined && changes.startDateISO !== task.startDateISO) {
    if (task.parentID || await hasChild(uid, task.id)) {
      throw new Error('Date changes are only allowed on a root task with no children')
    }
    changes.treeISOs = changes.startDateISO ? [changes.startDateISO] : []
  }
  if (Object.keys(changes).length) await tasks(uid).doc(task.id).update(changes)
  return present({ ...task, ...changes })
}

async function deleteTask (uid: string, { id }: { id: string }) {
  const [task, childExists] = await Promise.all([getTask(uid, id), hasChild(uid, id)])
  if (childExists) throw new Error('Only tasks with no children can be deleted')
  if (task.parentID && task.startDateISO) {
    throw new Error('A dated subtask has to be deleted in the app so the calendar dates stay correct')
  }
  await tasks(uid).doc(id).delete()
  return { id, deleted: true }
}

function redirectAllowed (redirectUri: string, redirectUris?: string[]) {
  let requested
  try { requested = new URL(redirectUri) } catch { return false }
  return (redirectUris || []).some(registered => {
    const allowed = new URL(registered)
    const loopback = requested.hostname === 'localhost' || requested.hostname === '127.0.0.1'
    if (loopback && requested.hostname === allowed.hostname) {
      return requested.protocol === allowed.protocol && requested.pathname === allowed.pathname
    }
    return requested.href === allowed.href
  })
}

async function clientMetadata (clientId: string) {
  let document
  try { document = JSON.parse((await fetchPublicHttps(clientId)).toString()) }
  catch (error) {
    if (error instanceof PublicHttpsError) throw new OAuthError(error.code, error.message)
    throw new OAuthError('invalid_request', error instanceof Error ? error.message : String(error))
  }
  if (document.client_id !== clientId) throw new OAuthError('invalid_request', 'client_id does not match its metadata')
  return document
}

export async function approveConsent (fields: Record<string, string>) {
  if (String(fields.method || '').toUpperCase() !== 'S256' || !fields.challenge) {
    throw new OAuthError('invalid_request', 'PKCE S256 is required')
  }
  const db = firestore() // initializes the app getAuth() uses
  const decoded = await getAuth().verifyIdToken(fields.idToken) // before any client_id fetch
  if (!decoded.email) throw new OAuthError('access_denied', 'A Google account email is required')
  const document = await clientMetadata(fields.clientId)
  if (!redirectAllowed(fields.redirectUri, document.redirect_uris)) {
    throw new OAuthError('invalid_request', 'redirect_uri is not registered for this client')
  }
  const code = randomBytes(32).toString('base64url')
  const grant = {
    uid: decoded.uid,
    clientId: fields.clientId,
    redirectUri: fields.redirectUri,
    challenge: fields.challenge,
    exp: Date.now() + CODE_MS
  }
  await db.collection('agentOauthCodes').doc(code).set(grant)
  const next = new URL(fields.redirectUri)
  next.searchParams.set('code', code)
  if (fields.state) next.searchParams.set('state', fields.state)
  return next.href
}

function pkce (verifier: string, challenge: string) {
  return sameString(createHash('sha256').update(verifier).digest('base64url'), challenge)
}

async function issueTokens (uid: string) {
  const refreshToken = randomBytes(32).toString('base64url')
  await firestore().collection('agentRefreshTokens').doc(refreshToken).set({ uid, exp: Date.now() + REFRESH_MS })
  return { access_token: signAccessToken(uid), token_type: 'Bearer', expires_in: ACCESS_S, refresh_token: refreshToken }
}

export async function exchangeToken (form: FormData) {
  const grant = form.get('grant_type')
  if (grant === 'refresh_token') return rotateRefresh(formString(form, 'refresh_token'))
  if (grant !== 'authorization_code') throw new OAuthError('unsupported_grant_type', 'Unsupported grant_type')
  const code = formString(form, 'code')
  const row = await takeGrant('agentOauthCodes', code)
  if (!row || row.exp < Date.now()) throw new OAuthError('invalid_grant', 'Authorization code expired')
  if (row.clientId !== form.get('client_id') || row.redirectUri !== form.get('redirect_uri')) {
    throw new OAuthError('invalid_grant', 'Authorization code does not match this client')
  }
  if (!pkce(formString(form, 'code_verifier'), row.challenge)) throw new OAuthError('invalid_grant', 'PKCE verification failed')
  return issueTokens(row.uid)
}

async function takeGrant (collection: string, id: string) {
  if (!id) return null
  const ref = firestore().collection(collection).doc(id)
  return firestore().runTransaction(async (tx) => {
    const snap = await tx.get(ref)
    if (!snap.exists) return null
    tx.delete(ref)
    return snap.data()
  })
}

async function rotateRefresh (refreshToken: string) {
  const row = await takeGrant('agentRefreshTokens', refreshToken)
  if (!row || row.exp < Date.now()) throw new OAuthError('invalid_grant', 'Refresh token expired')
  return issueTokens(row.uid)
}
