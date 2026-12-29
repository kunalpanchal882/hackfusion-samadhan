export interface McpToken {
  token: string;
  /** Address of the MCP server that accepts the token. */
  url: string;
  /** ISO 8601. */
  expiresAt: string;
}
