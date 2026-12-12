import { fail, redirect, isRedirect } from '@sveltejs/kit'
import { approveConsent, formString } from '$lib/features/agent-mcp/server.ts'

export const actions = {
  allow: async ({ request }) => {
    const form = await request.formData()
    try {
      const location = await approveConsent({
        idToken: formString(form, 'idToken'),
        clientId: formString(form, 'client_id'),
        redirectUri: formString(form, 'redirect_uri'),
        challenge: formString(form, 'code_challenge'),
        method: formString(form, 'code_challenge_method'),
        state: formString(form, 'state')
      })
      redirect(303, location)
    } catch (error) {
      if (isRedirect(error)) throw error
      console.error('approveConsent failed', error)
      return fail(400, { message: error instanceof Error ? error.message : String(error) })
    }
  }
}
