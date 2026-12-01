import { handleMcp } from '$lib/server/mcp/server.js'

// Firestore `schema-compliant` is in asia-northeast1 (Tokyo). Running this
// function in hnd1 keeps each Firestore round trip in-region.
export const config = { regions: ['hnd1'] }

export function POST ({ request }) {
  return handleMcp(request)
}

export function GET ({ request }) {
  return handleMcp(request)
}

export function DELETE ({ request }) {
  return handleMcp(request)
}
