import { exchangeToken, OAuthError } from '$lib/features/agent-mcp/server.ts'

export async function POST ({ request }) {
  try {
    return Response.json(await exchangeToken(await request.formData()))
  } catch (error) {
    if (error instanceof OAuthError) {
      return Response.json(
        { error: error.code, error_description: error.message },
        { status: error.status }
      )
    }
    throw error
  }
}
