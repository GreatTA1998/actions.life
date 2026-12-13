// MCP OAuth reuses /auth/callback for Google sign-in. Stash the authorize URL
// here so the shared callback can return to /oauth/authorize instead of /:uid.
const KEY = 'agent-oauth-return'

export function rememberAgentOauthReturn () {
  sessionStorage.setItem(KEY, location.pathname + location.search)
}

export function consumeAgentOauthReturn (fallback: string) {
  const next = sessionStorage.getItem(KEY)
  sessionStorage.removeItem(KEY)
  return next || fallback
}
