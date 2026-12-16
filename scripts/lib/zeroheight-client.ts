/**
 * Connects to the ZeroHeight MCP. Shared by build-guidance (weekly sync) and
 * check-drift (PR check) so rate limits and auth live in one place.
 *
 * Two ways to authenticate, checked in this order:
 *
 * 1. API credentials (CI/CD): ZEROHEIGHT_CLIENT_ID and ZEROHEIGHT_ACCESS_TOKEN,
 *    sent as X-API-CLIENT / X-API-KEY to the team endpoint. These connections
 *    are read only on ZeroHeight's side, whatever scopes the token has, and
 *    reach every styleguide the token can see, so tools need a styleguideId.
 * 2. ZEROHEIGHT_MCP_URL: an "access via link" URL bound to one styleguide.
 *    ZeroHeight is deprecating these, so prefer 1.
 */

import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';

export const STYLEGUIDE_ID = 131542;

const TEAM_ENDPOINT = 'https://mcp.zeroheight.com/mcp';

export type ZeroHeightCredentials =
  | { kind: 'headers'; clientId: string; accessToken: string }
  | { kind: 'url'; url: string };

/** The credentials in `env`, or undefined when none are set (fork PRs, local runs). */
export function credentialsFromEnv(
  env: Record<string, string | undefined>,
): ZeroHeightCredentials | undefined {
  const clientId = env.ZEROHEIGHT_CLIENT_ID;
  const accessToken = env.ZEROHEIGHT_ACCESS_TOKEN;
  if (clientId && accessToken) {
    return { kind: 'headers', clientId, accessToken };
  }
  if (env.ZEROHEIGHT_MCP_URL) {
    return { kind: 'url', url: env.ZEROHEIGHT_MCP_URL };
  }
  return undefined;
}

export type ToolText = (
  name: string,
  args: Record<string, unknown>,
) => Promise<string>;

export async function connect(
  creds: ZeroHeightCredentials,
  clientName: string,
): Promise<{ client: Client; text: ToolText }> {
  const client = new Client({ name: clientName, version: '1.0.0' });
  const transport =
    creds.kind === 'headers'
      ? new StreamableHTTPClientTransport(new URL(TEAM_ENDPOINT), {
          requestInit: {
            headers: {
              'X-API-CLIENT': creds.clientId,
              'X-API-KEY': creds.accessToken,
            },
          },
        })
      : new StreamableHTTPClientTransport(new URL(creds.url));
  await client.connect(transport);
  const text: ToolText = async (name, args) => {
    const r = await client.callTool({ name, arguments: args });
    return (r.content as Array<{ type: string; text?: string }>)
      .filter((c) => c.type === 'text')
      .map((c) => c.text ?? '')
      .join('');
  };
  return { client, text };
}

/**
 * Reads pages one at a time within ZeroHeight's limit of 30 requests per 30 s.
 * A valid page starts with YAML front matter; anything else is an error
 * message (rate limit, auth) that must not be treated as page content.
 */
export function pageReader(
  text: ToolText,
): (id: number, name: string) => Promise<string> {
  let first = true;
  return async (id, name) => {
    let last = '';
    for (let attempt = 0; attempt < 4; attempt++) {
      if (!first || attempt > 0) {
        await new Promise((r) => setTimeout(r, 1100 * (attempt + 1)));
      }
      first = false;
      last = await text('get-page', { pageId: id });
      if (last.startsWith('---')) return last;
      console.warn(`    retry ${attempt + 1}: ${last.slice(0, 120)}`);
    }
    throw new Error(`get-page ${id} (${name}) failed: ${last.slice(0, 200)}`);
  };
}
