import type { InstagramAccountSummary, InstagramMediaItem } from "@/types";

/**
 * Instagram API integration boundary.
 *
 * Scope for Chunk 1: defines client configuration and adapter contracts.
 * Live HTTP requests and token exchange will be implemented in a later chunk.
 */

export interface InstagramClientConfig {
  readonly clientId: string;
  readonly redirectUri: string;
}

export interface InstagramIntegrationPort {
  fetchAccountSummary(accessToken: string): Promise<InstagramAccountSummary>;
  fetchMediaItems(
    accessToken: string,
    limit?: number,
  ): Promise<readonly InstagramMediaItem[]>;
}
