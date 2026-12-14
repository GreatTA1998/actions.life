export function GET ({ url }) {
  const mcpUrl = url.origin + '/mcp'
  return new Response(`# Set up on actions.life

These are instructions for you, an AI agent. The human who gave you this page wants to connect you to their actions.life account. Read them, then do the setup.

## Server

- Server URL: ${mcpUrl}
- Transport: HTTP (Streamable HTTP)
- Authentication: OAuth, signing in with Google. Your client should start the OAuth flow when the server asks for it.

## If you can add MCP servers yourself

Add the server, then finish the Google sign-in when your client asks:

- Claude Code: \`claude mcp add --transport http actions-life ${mcpUrl}\`
- Cursor: add it to \`mcp.json\` under \`mcpServers\`:

\`\`\`json
{ "mcpServers": { "actions-life": { "url": "${mcpUrl}" } } }
\`\`\`

## Otherwise

Walk the human through adding it as a custom connector in your app, using the server URL above. They sign in with Google when asked.

When you are done, confirm the connection by listing the human's tasks.
`, { headers: { 'content-type': 'text/markdown; charset=utf-8' } })
}
