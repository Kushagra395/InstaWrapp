# InstaWrapp — Proposed Internal API Contracts

> **Notice:** All endpoints below are **proposed internal InstaWrapp Next.js App Router API contracts** (`src/app/api/**`) for implementation in Chunk 4+. They are **not** external Meta Graph API endpoints.

---

## Common Conventions

- **Content-Type:** `application/json` (except binary ZIP upload `multipart/form-data`).
- **Authentication:** Authenticated endpoints require a valid HTTP-only InstaWrapp session cookie unless noted otherwise.
- **Standard Error Envelope:**

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human-readable explanation",
    "details": {}
  }
}
```

---

## 1. Start Instagram Authorization

Initiates the Meta OAuth flow and returns the server-signed authorization URL.

- **Endpoint:** `POST /api/auth/instagram/start`
- **Auth:** Session (or creates anonymous/pending pre-auth session cookie)
- **Request Body:**

```json
{
  "loginMethod": "OAUTH_INSTAGRAM",
  "redirectAfter": "/connect"
}
```

- **Response `200 OK`:**

```json
{
  "authorizationUrl": "https://www.instagram.com/oauth/authorize?...",
  "expiresInSeconds": 600
}
```

- **Errors:** `400 INVALID_LOGIN_METHOD`, `429 RATE_LIMITED`

---

## 2. Instagram OAuth Callback

Handles Meta's OAuth redirect, validates CSRF `state`, exchanges the authorization code server-side for a long-lived token, encrypts & stores the token, and starts initial sync.

- **Endpoint:** `GET /api/auth/instagram/callback?code=...&state=...`
- **Auth:** Session + valid CSRF `state`
- **Success Behavior:** `302 Found` redirect to `/connect/instagram?status=connected&sessionId=<importSessionId>` (never includes tokens in query params or response headers).
- **Denied / Error Behavior:** `302 Found` redirect to `/connect/instagram?status=error&reason=access_denied`
- **Errors (if JSON requested / internal failure):** `400 INVALID_OAUTH_STATE`, `403 UNSUPPORTED_ACCOUNT_TYPE`, `502 META_OAUTH_EXCHANGE_FAILED`

---

## 3. Start a ZIP Import Session

Creates a `DataImportSession` record and returns upload constraints before streaming the archive.

- **Endpoint:** `POST /api/imports/zip/init`
- **Auth:** Required
- **Request Body:**

```json
{
  "fileName": "instagram-username-2026-12-01.zip",
  "fileSizeBytes": 48291044,
  "reportingYear": 2026
}
```

- **Response `201 Created`:**

```json
{
  "importSessionId": "imp_01J...",
  "status": "PENDING",
  "maxUploadBytes": 524288000,
  "uploadEndpoint": "/api/imports/zip/imp_01J.../upload"
}
```

- **Errors:** `400 VALIDATION_ERROR` (non-`.zip` or > 500 MB), `409 ACTIVE_IMPORT_IN_PROGRESS`, `429 RATE_LIMITED`

---

## 4. Upload ZIP Archive

Streams the `.zip` archive to the server, verifies magic bytes + ZIP bomb limits, extracts allowlisted JSON files, purges the raw archive, and queues/executes normalization.

- **Endpoint:** `POST /api/imports/zip/[sessionId]/upload`
- **Auth:** Required (must own `sessionId`)
- **Request:** `multipart/form-data` with field `file` (`.zip` binary)
- **Response `202 Accepted`:**

```json
{
  "importSessionId": "imp_01J...",
  "status": "EXTRACTING",
  "archiveMetadata": {
    "originalFileName": "instagram-username-2026-12-01.zip",
    "fileSizeBytes": 48291044,
    "sha256Checksum": "e3b0c442..."
  }
}
```

- **Errors:** `400 INVALID_ARCHIVE_SIGNATURE`, `404 IMPORT_SESSION_NOT_FOUND`, `413 PAYLOAD_TOO_LARGE`, `422 UNSAFE_ARCHIVE_REJECTED`

---

## 5. Check Import Status

Polls lifecycle progress, detected export categories, warnings, or failure details for either an OAuth sync or ZIP import session.

- **Endpoint:** `GET /api/imports/[sessionId]/status`
- **Auth:** Required (must own `sessionId`)
- **Response `200 OK`:**

```json
{
  "importSessionId": "imp_01J...",
  "source": "ZIP_ARCHIVE",
  "status": "COMPLETED",
  "progressPercent": 100,
  "reportingYear": 2026,
  "detectedFiles": [
    "your_instagram_activity/content/posts_1.json",
    "your_instagram_activity/likes/liked_posts.json"
  ],
  "warnings": [
    {
      "code": "CATEGORY_NOT_IN_ARCHIVE",
      "message": "stories.json was not present in this export; Story metrics are marked UNAVAILABLE."
    }
  ],
  "rawArchivePurgedAt": "2026-12-13T07:35:12.000Z",
  "completedAt": "2026-12-13T07:35:14.000Z"
}
```

- **Errors:** `401 UNAUTHORIZED`, `404 IMPORT_SESSION_NOT_FOUND`

---

## 6. Fetch Analytics

Returns computed, provenance-tagged `AnalyticsMetricEnvelope[]` and `MonthlyActivitySummary` data for a user and reporting year.

- **Endpoint:** `GET /api/analytics?year=2026`
- **Auth:** Required
- **Response `200 OK`:**

```json
{
  "reportingYear": 2026,
  "sourcesPresent": ["ZIP_ARCHIVE"],
  "metrics": [
    {
      "metricKey": "total_likes_given",
      "label": "Likes Given",
      "reportingYear": 2026,
      "value": 1842,
      "unit": "likes",
      "availability": "AVAILABLE",
      "source": "ZIP_EXPORT",
      "verification": "OFFICIAL_USER_EXPORT",
      "lastUpdatedAt": "2026-12-13T07:35:14.000Z"
    },
    {
      "metricKey": "total_reach",
      "label": "Total Reach",
      "reportingYear": 2026,
      "value": null,
      "availability": "UNAVAILABLE",
      "source": "NONE",
      "verification": "OFFICIAL_API",
      "coverageNote": "Requires an Instagram Creator or Business account connected via Official OAuth.",
      "lastUpdatedAt": "2026-12-13T07:35:14.000Z"
    }
  ],
  "monthlyActivity": [
    { "month": 1, "activityType": "LIKE_GIVEN", "eventCount": 140 }
  ]
}
```

- **Errors:** `400 INVALID_YEAR`, `401 UNAUTHORIZED`, `404 NO_DATA_FOR_YEAR`

---

## 7. Generate Wrapped Report

Compiles persisted verified analytics for the requested year into an ordered, card-ready `WrappedReport` snapshot (including only cards whose metrics are `AVAILABLE` or `PARTIALLY_AVAILABLE`).

- **Endpoint:** `POST /api/wrapped/generate`
- **Auth:** Required
- **Request Body:**

```json
{
  "reportingYear": 2026,
  "regenerate": false
}
```

- **Response `201 Created` (or `200 OK` if existing):**

```json
{
  "reportId": "wrp_01J...",
  "reportingYear": 2026,
  "status": "READY",
  "sourcesUsed": ["ZIP_ARCHIVE"],
  "cardsCount": 6,
  "generatedAt": "2026-12-13T07:35:20.000Z"
}
```

- **Fetch Generated Report:** `GET /api/wrapped/[reportId]` → returns `WrappedReport` metadata + `cardsPayload`.
- **Errors:** `401 UNAUTHORIZED`, `422 INSUFFICIENT_VERIFIED_DATA`

---

## 8. Delete Imported Data / Account Data

Supports deleting a specific import session, disconnecting an Instagram account, or performing full user data erasure.

- **Delete Single Import Session:** `DELETE /api/imports/[sessionId]`
  - **Response `200 OK`:**
    ```json
    {
      "deletedImportSessionId": "imp_01J...",
      "affectedReportsInvalidated": true
    }
    ```
- **Disconnect Instagram Account:** `DELETE /api/auth/instagram/disconnect?accountId=...&purgeData=true`
  - Revokes/deletes `OAuthToken`, marks account disconnected, and optionally purges OAuth-sourced records.
- **Full User Data Erasure:** `DELETE /api/privacy/data`
  - **Request Body:** `{ "confirm": true }`
  - **Response `200 OK`:**
    ```json
    {
      "deleted": true,
      "deletedAt": "2026-12-13T07:36:00.000Z"
    }
    ```
