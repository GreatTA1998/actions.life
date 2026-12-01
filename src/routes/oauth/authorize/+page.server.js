import { fail, redirect, isRedirect } from '@sveltejs/kit'
import { approveConsent } from '$lib/server/mcp/oauth.js'

// Firestore `schema-compliant` is in asia-northeast1 (Tokyo). Running this
// function in hnd1 keeps each Firestore round trip in-region.
export const config = { regions: ['hnd1'] }

export function load ({ setHeaders }) {
  setHeaders({
    'X-Frame-Options': 'DENY',
    'Content-Security-Policy': "frame-ancestors 'none'"
  })
}

export const actions = {
  allow: async ({ request }) => {
    const form = await request.formData()
    try {
      const location = await approveConsent({
        idToken: form.get('idToken'),
        clientId: form.get('client_id'),
        redirectUri: form.get('redirect_uri'),
        challenge: form.get('code_challenge'),
        method: form.get('code_challenge_method'),
        state: form.get('state')
      })
      redirect(303, location)
    } catch (error) {
      if (isRedirect(error)) throw error
      return fail(400, { message: error.message })
    }
  }
}
