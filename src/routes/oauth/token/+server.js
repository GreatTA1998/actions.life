import { exchangeToken } from '$lib/server/mcp/oauth.js'

// Firestore `schema-compliant` is in asia-northeast1 (Tokyo). Running this
// function in hnd1 keeps each Firestore round trip in-region.
export const config = { regions: ['hnd1'] }

export async function POST ({ request }) {
  try {
    return Response.json(await exchangeToken(await request.formData()))
  } catch (error) {
    return Response.json(
      { error: error.code || 'invalid_grant', error_description: error.message },
      { status: error.code === 'server_error' ? 500 : 400 }
    )
  }
}
