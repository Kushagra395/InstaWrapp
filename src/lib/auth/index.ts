export {
  SESSION_COOKIE_NAME,
  clearSessionCookie,
  getCurrentSession,
  requireAuthSession,
  setSessionCookie,
} from "./cookies";
export {
  ResendMagicLinkMailer,
  createDefaultMagicLinkMailer,
} from "./mailer";
export type { MagicLinkMailer, SendMagicLinkParams } from "./mailer";
export {
  MAGIC_LINK_TTL_MINUTES,
  SESSION_TTL_DAYS,
  requestMagicLink,
  revokeSessionToken,
  validateSessionToken,
  verifyMagicLink,
} from "./service";
export type {
  AuthenticatedSession,
  AuthenticatedUser,
  RequestMagicLinkInput,
  RequestMagicLinkResult,
  VerifyMagicLinkInput,
  VerifyMagicLinkResult,
} from "./service";
export { generateOpaqueToken, hashOpaqueToken } from "./tokens";

/**
 * Instagram OAuth adapter contracts remain reserved for Chunk 5/6.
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
