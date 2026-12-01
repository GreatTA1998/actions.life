import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js'
import { z } from 'zod'
import { uidFrom } from './tokens.js'
import { taskFields, listTasks, createTask, updateTask, deleteTask } from './tasks.js'

const TOOLS = [
  {
    name: 'list_tasks',
    description: 'List tasks. With no filters, returns tasks on the list. startDate and endDate are yyyy-MM-dd.',
    inputSchema: { onList: z.boolean().optional(), startDate: z.string().optional(), endDate: z.string().optional() },
    run: listTasks
  },
  {
    name: 'create_task',
    description: 'Create a root task (no parent) at the top of the list. Scheduling in simple mode takes it off the list.',
    inputSchema: taskFields,
    run: createTask
  },
  {
    name: 'update_task',
    description: 'Update a task by id. A date change is only allowed on a root task with no children. simpleMode matches the app.',
    inputSchema: { id: z.string(), ...taskFields.shape },
    run: updateTask
  },
  {
    name: 'delete_task',
    description: 'Delete one task by id. Refuses when it has children or is a dated subtask.',
    inputSchema: { id: z.string() },
    run: deleteTask
  }
]

function json (body, status, headers = {}) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...headers } })
}

function unauthorized (origin) {
  return json({ error: 'invalid_token', error_description: 'Authentication required' }, 401, {
    'WWW-Authenticate': `Bearer error="invalid_token", error_description="Authentication required", resource_metadata="${origin}/.well-known/oauth-protected-resource/mcp", scope="tasks"`
  })
}

function callsTool (body) {
  const messages = Array.isArray(body) ? body : [body]
  return messages.some(message => message?.method === 'tools/call')
}

export async function handleMcp (request) {
  // Stateless JSON transport: GET would wait for an SSE stream and hit the
  // Vercel 15s timeout. Clients should POST.
  if (request.method !== 'POST') return json({ error: 'method_not_allowed' }, 405, { allow: 'POST' })
  let body
  try { body = await request.json() }
  catch { return Response.json({ error: 'invalid_request' }, { status: 400 }) }
  const uid = uidFrom(request)
  if (callsTool(body) && !uid) return unauthorized(new URL(request.url).origin)
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true
  })
  await buildServer(uid).connect(transport)
  return transport.handleRequest(request, { parsedBody: body })
}

function buildServer (uid) {
  const mcp = new McpServer({ name: 'actions-life', version: '1.0.0' })
  for (const { name, description, inputSchema, run } of TOOLS) {
    mcp.registerTool(name, { description, inputSchema }, async (args) => {
      try {
        if (!uid) throw new Error('Authentication required')
        return { content: [{ type: 'text', text: JSON.stringify(await run(uid, args)) }] }
      } catch (error) {
        return { isError: true, content: [{ type: 'text', text: error.message }] }
      }
    })
  }
  return mcp
}
