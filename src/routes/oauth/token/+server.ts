import { exchangeToken } from '$lib/features/agent-mcp/server.ts'

export async function POST ({ request }) {
  try {
    return Response.json(await exchangeToken(await request.formData()))
  } catch (error) {
    return Response.json(
      { error: (error as Error & { code?: string }).code || 'invalid_grant', error_description: (error as Error).message },
      { status: (error as Error & { code?: string }).code === 'server_error' ? 500 : 400 }
    )
  }
}
