import { handleMcp } from '$lib/server/agent.js'

export function POST ({ request }) {
  return handleMcp(request)
}
