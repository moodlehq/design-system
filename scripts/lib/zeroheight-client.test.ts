import { describe, expect, it } from 'vitest';

import { credentialsFromEnv } from './zeroheight-client';

describe('credentialsFromEnv', () => {
  it('prefers API credentials over a link URL', () => {
    expect(
      credentialsFromEnv({
        ZEROHEIGHT_CLIENT_ID: 'zhci_x',
        ZEROHEIGHT_ACCESS_TOKEN: 'zhat_y',
        ZEROHEIGHT_MCP_URL: 'https://example.test/mcp',
      }),
    ).toEqual({ kind: 'headers', clientId: 'zhci_x', accessToken: 'zhat_y' });
  });

  it('falls back to the link URL', () => {
    expect(
      credentialsFromEnv({ ZEROHEIGHT_MCP_URL: 'https://example.test/mcp' }),
    ).toEqual({ kind: 'url', url: 'https://example.test/mcp' });
  });

  it('needs both halves of the API credentials', () => {
    expect(
      credentialsFromEnv({ ZEROHEIGHT_CLIENT_ID: 'zhci_x' }),
    ).toBeUndefined();
    expect(
      credentialsFromEnv({ ZEROHEIGHT_ACCESS_TOKEN: 'zhat_y' }),
    ).toBeUndefined();
  });

  it('returns nothing when no credentials are set (fork PRs)', () => {
    expect(credentialsFromEnv({})).toBeUndefined();
  });
});
