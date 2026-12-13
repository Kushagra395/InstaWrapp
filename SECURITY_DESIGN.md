# InstaWrapp — Security & Privacy Architecture

This document defines the security controls for authentication, Meta OAuth token custody, untrusted ZIP archive ingestion, rate limiting, and user-controlled data deletion.

---

## 1. Threat Model & Core Security Principles

1. **Zero Password Custody:** InstaWrapp never requests, accepts, or stores Instagram account passwords.
2. **Server-Side Token Isolation:** OAuth access tokens exist exclusively in encrypted database columns and transient server memory during Graph API calls.
3. **Untrusted Archive Assumption:** Every uploaded ZIP archive is treated as potentially malformed, oversized (ZIP bomb), or path-traversal-malicious until verified.
4. **Minimal Data Retention:** Raw ZIP archives are transient inputs; private DM threads (`messages/inbox/`) and account contact PII (emails, phone numbers) are never persisted.

---

## 2. OAuth Token Encryption & Server-Side Custody

### 2.1 Envelope / Authenticated Encryption
- **Algorithm:** `AES-256-GCM` using Node.js `crypto`.
- **Key Management:** Master 256-bit key loaded from server-only environment variable (`TOKEN_ENCRYPTION_KEY`), validated via `getServerEnv()`.
- **Per-Token Cryptographic Material:**
  - Generate a fresh cryptographically random 96-bit (12-byte) `iv` for every write/refresh.
  - Persist `encryptedAccessToken`, `encryptionIv`, `encryptionAuthTag`, and `keyVersion` in `OAuthToken`.
  - Never reuse an `(keyVersion, iv)` pair.
- **Key Rotation:** Incrementing `keyVersion` allows zero-downtime key rotation via a background re-encryption migration.

### 2.2 Strict Anti-Leakage Boundaries
- `OAuthToken` fields are **never** included in Prisma `select` projections returned to Next.js Server Component props, API responses, error stack traces, or structured logs.
- Logging middleware redacts `access_token`, `client_secret`, `authorization`, and `cookie` headers automatically.
- On account disconnect, the server deletes the `OAuthToken` row immediately and revokes permissions where supported.

---

## 3. Authentication, Authorization & CSRF Protection

- **Session Model:** Signed/encrypted `HttpOnly`, `Secure` (in production), `SameSite=Lax` session cookie (`src/lib/auth/`).
- **OAuth CSRF / State Binding:**
  - `POST /api/auth/instagram/start` generates a cryptographically random `state` nonce (256-bit) stored server-side (or signed short-lived cookie) bound to the user's session ID with a 10-minute TTL.
  - `GET /api/auth/instagram/callback` verifies `state` in constant time (`crypto.timingSafeEqual`) before exchanging the authorization code.
- **Resource Ownership (IDOR Prevention):**
  - Every query/mutation on `DataImportSession`, `AnalyticsResult`, `WrappedReport`, and `ConnectedInstagramAccount` MUST filter by `userId: session.userId` inside the database query.
  - Public sharing (`/wrapped/share/[slug]`) is strictly opt-in (`isPublic = true`) and serves only the pre-sanitized `cardsPayload` snapshot (never raw activities or account IDs).

---

## 4. ZIP Upload & Archive Defense Pipeline

```mermaid
flowchart LR
    Upload["Client Upload (<= 500 MB)"] --> Magic["1. Magic Bytes & MIME Check\n(PK\\x03\\x04)"]
    Magic --> Header["2. Central Directory Inspection\n(No Decompression Yet)"]
    Header --> Guard["3. ZIP Bomb & Path Guard\n- Max 5,000 entries\n- Max 1.5 GB uncompressed\n- Ratio <= 100:1\n- No '..' or symlinks"]
    Guard --> Allowlist["4. Allowlist Filter\nExtract ONLY recognized .json files\n(Skip media binaries & DMs)"]
    Allowlist --> Stream["5. Streaming Inflate with\nRunning Byte Counter + 50 MB/file cap"]
    Stream --> Parse["6. Zod Schema Validation"]
    Parse --> Purge["7. Immediate Raw ZIP Purge\n(Record purgedAt timestamp)"]
```

### 4.1 Upload & File Size Limits
- **Compressed Upload Limit:** `500 MB` maximum (aligned with frontend UI validation in `ZipUploadPanel`).
- **Signature Verification:** Inspect the first 4 bytes of the uploaded stream (`0x50 0x4B 0x03 0x04` or empty archive signature `0x50 0x4B 0x05 0x06`) rather than trusting file extension or `Content-Type` header alone.

### 4.2 ZIP Bomb & Malware Protection
1. **Never execute or extract to public paths:** Archives are processed inside an isolated, non-executable temporary workspace or memory/stream pipeline.
2. **Central Directory Pre-Scan:** Before inflating any entry, inspect central directory metadata:
   - Reject if entry count exceeds `5,000`.
   - Reject if declared total uncompressed size exceeds `1.5 GB`.
   - Reject if any entry compression ratio exceeds `100:1`.
3. **Runtime Byte Counting (Anti-Spoofed Headers):** Because malicious ZIPs can lie in central directory headers, the inflate stream MUST track actual decompressed bytes in real time and abort immediately if total bytes exceed `1.5 GB` or a single JSON file exceeds `50 MB`.
4. **Path Traversal & Symlink Defense:**
   - Reject entries containing `..`, leading `/`, Windows drive letters, null bytes, or symlink external file attributes.
5. **Strict JSON Allowlist:**
   - Ignore all `.jpg`, `.mp4`, `.webp`, `.html`, `.exe`, `.sh`, etc.
   - Ignore `messages/` and `security_and_login_information/` directories completely.
   - Only inflate `.json` files matching recognized Instagram activity/content patterns (`posts_*.json`, `reels*.json`, `stories.json`, `liked_posts.json`, `liked_comments.json`, `post_comments_*.json`, `followers_*.json`, `following.json`, `profile_information.json`, and optional allowlisted watch-log JSONs).

---

## 5. User Consent, Retention & Data Deletion

- **Explicit Consent:**
  - Before OAuth redirect: user sees exact requested scopes and account-type limitations.
  - Before ZIP upload: user acknowledges transient processing and non-retention of raw files.
- **Retention Schedule:**
  - **Raw ZIP files:** Purged immediately after parsing completes (`UploadedArchiveMetadata.purgedAt` set); automated sweep deletes any orphaned/failed upload buffers older than **1 hour**.
  - **OAuth tokens:** Revoked/deleted immediately on user disconnect, or purged after expiration + inactivity window.
  - **Normalized data & Wrapped reports:** Retained only while the user keeps their account/report active; deletable on demand.
- **Data Deletion:**
  - **Per-import deletion:** Deletes `DataImportSession` and cascades to its `NormalizedActivity` / `MediaRecord` rows, then recomputes or invalidates affected `AnalyticsResult` / `WrappedReport`.
  - **Full deletion (`DELETE /api/privacy/data`):** Atomic database transaction deleting all `User` records (cascading across all 10 tables) and clearing the active session cookie.

---

## 6. API Rate Limiting & Abuse Protection

| Layer | Control |
| :--- | :--- |
| **Inbound Auth / OAuth Routes** | Sliding-window limit (e.g., `10 requests / min` per IP) to prevent state-generation floods. |
| **Inbound ZIP Upload Init / Upload** | Sliding-window limit (e.g., `5 uploads / hour` per user/IP) + concurrency cap (`1 active import` per user at a time). |
| **Inbound Read / Wrapped Routes** | Standard limit (`60 requests / min` per user/IP). |
| **Outbound Meta Graph API** | Respect `X-App-Usage` and `X-Business-Use-Case-Usage` headers; pause/backoff when usage crosses `75%`; exponential backoff + jitter on HTTP `429` or Meta codes `4` / `17`. |

---

## 7. Private Information Filtering Rules

During JSON normalization (`src/lib/parsers/` → `src/lib/normalization/`), the following fields are **explicitly dropped before database insertion**:
- Direct Message threads, sender names, message bodies, attachments (`messages/inbox/**`).
- User email addresses, phone numbers, residential addresses, device IP login histories, password-change logs.
- Raw media image/video binaries.
