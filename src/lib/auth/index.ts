/**
 * Authentication and session management module boundary.
 *
 * Scope for Chunk 1: defines typed contracts only.
 * OAuth flows, session signing, and token refresh belong to later chunks.
 */

export interface AuthSession {
  readonly userId: string;
  readonly provider: "instagram";
  readonly expiresAtIso: string;
}

export interface AuthProviderAdapter {
  getAuthorizationUrl(state: string): Promise<string>;
  getCurrentSession(): Promise<AuthSession | null>;
}
