export function mcpSetupPrompt () {
  const mcpUrl = window.location.origin + '/mcp'
  return 'Connect the actions.life MCP server at ' + mcpUrl + '. If you can add MCP servers yourself (e.g. Claude Code: claude mcp add --transport http actions-life ' + mcpUrl + ', or Cursor mcp.json), do it. Otherwise, walk me through adding it as a custom connector in this app. It signs in with Google.'
}
