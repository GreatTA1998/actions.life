import { handleMcp } from '$lib/features/agent-mcp/server.ts'

export function POST ({ request }) {
  return handleMcp(request)
}
