import { handleMcp } from '$lib/features/agent-mcp/server.js'

export function POST ({ request }) {
  return handleMcp(request)
}
