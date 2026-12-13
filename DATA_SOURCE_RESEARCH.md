# InstaWrapp — Data Source Research Report

> **Research Date:** December 2026  
> **Scope:** Official Meta Instagram Platform APIs & Instagram Accounts Center Data Export (JSON)  
> **Policy:** Every capability below is strictly categorized into **Confirmed Available**, **Available with Restrictions**, **Not Available via Documented Interfaces**, or **Unknown / Requires Real-World Testing**. Nothing is fabricated or assumed.

---

## 1. Documentation Verification Summary

| Source URL | Status & Applicability | Notes |
| :--- | :--- | :--- |
| `https://developers.facebook.com/docs/instagram-platform/` | **Current & Applicable** | Canonical entry point for the modern Instagram Platform (Business & Creator accounts). |
| `https://developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login/` | **Current & Recommended for OAuth** | Primary OAuth path (`graph.instagram.com`) for Instagram Business & Creator accounts **without** requiring a linked Facebook Page. |
| `https://developers.facebook.com/docs/instagram-platform/instagram-api-with-facebook-login/` | **Current (Secondary / Legacy-compatible)** | Uses `graph.facebook.com`; requires the Instagram Professional account to be linked to a Facebook Page and admin/task permissions on that Page. |
| `https://developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login/insights/` | **Current & Applicable** | Documents `GET /<IG_MEDIA_ID>/insights` and `GET /<IG_ACCOUNT_ID>/insights` under Instagram Login. |
| `https://help.instagram.com/181231772500920` | **Current & Applicable (User Export)** | Instagram Help documentation for **Download Your Information / Export Your Information** via Meta Accounts Center (supports Personal, Creator, and Business accounts). |
| *Instagram Basic Display API* | **Deprecated / Shut Down** | Officially shut down by Meta on **December 4, 2024**. Personal consumer accounts no longer have an official third-party OAuth API for reading profile/media feeds. |

---

## 2. Method A — Official Instagram Platform OAuth & API Investigation

### 2.1 OAuth Authentication & Supported Account Types
- **Confirmed Available (with Account Restrictions):**
  - **Instagram API with Instagram Login (`graph.instagram.com`)**: Supports **Instagram Business** and **Instagram Creator** accounts via Business Login for Instagram. Does **not** require a linked Facebook Page.
  - **Instagram API with Facebook Login (`graph.facebook.com`)**: Supports **Instagram Business** and **Instagram Creator** accounts **only if** linked to a Facebook Page where the user holds appropriate Page access.
- **Not Available:**
  - **Personal (non-professional) Instagram accounts** cannot authorize via either official Instagram Platform API since the shutdown of Basic Display API on December 4, 2024. Users with Personal accounts must either switch to a Professional (Creator/Business) account or use **Method B (ZIP Export)**.

### 2.2 Permissions & Scopes
- **Confirmed Available (Instagram Login — `instagram_business_*` family):**
  - `instagram_business_basic` — Read basic profile metadata and published media.
  - `instagram_business_manage_insights` — Read account-level and media-level Insights.
  - `instagram_business_manage_comments` — Read and manage comments on media owned by the account.
  - `instagram_business_content_publish` — Publish media (not needed for InstaWrapp read-only Wrapped reports; **should NOT be requested** to adhere to least privilege).
  - `instagram_business_manage_messages` — Messaging access (not needed for InstaWrapp; **should NOT be requested**).
  - *Deprecation note:* Legacy short names (`business_basic`, `business_manage_insights`, etc.) were deprecated on **January 27, 2025**.
- **Confirmed Available (Facebook Login):**
  - `instagram_basic`, `instagram_manage_insights`, `pages_read_engagement`, `pages_show_list`.
- **Available with Restrictions (App Review):**
  - **Standard Access** only works for app developers/testers listed in the Meta App Dashboard.
  - **Advanced Access** (required for public end-users) requires passing **Meta App Review** (screencasts, privacy policy, justified scope usage) and often **Meta Business Verification**.

### 2.3 Profile, Media, Reels, Comments & Insights
- **Profile Information (`GET /{api-version}/me` or `/{ig-user-id}`):**
  - **Confirmed Available:** Account ID, `username`, profile picture/basic metadata (exact fields depend on granted `instagram_business_basic` / `instagram_basic` access).
- **Published Media & Reels (`GET /{api-version}/me/media`):**
  - **Confirmed Available:** `id`, `caption`, `media_type` (`IMAGE`, `VIDEO`, `CAROUSEL_ALBUM`), `media_url`, `permalink`, `timestamp`, `thumbnail_url` (videos/reels), `children{media_url,media_type}`, `username`, `like_count`, `comments_count`.
  - **Available with Restrictions:** Live Stories expire after 24 hours unless queried while active or archived/retained via Insights snapshots; historical Stories beyond the 24-hour window are generally not returned via `/me/media`.
- **Insights (`GET /{ig-media-id}/insights` & `GET /{ig-account-id}/insights`):**
  - **Confirmed Available (Updated 2025/2026 Metrics):**
    - `views` — Unified metric replacing deprecated `impressions`, `plays`, `clips_replays_count`, and `ig_reels_aggregated_all_plays_count`.
    - `reach` — Unique accounts that saw the content/account.
    - `total_views`, `total_likes`, `total_comments` (and interaction breakdowns where supported per media type/API version).
    - Account-level `insights` supports time-based pagination (`since` / `until`), though Meta imposes historical lookback limits (typically up to 2 years / rolling retention windows depending on metric — **exact lookback bounds per metric require real-world testing against the target Graph API version**).
  - **Deprecated / Unavailable:** `impressions` and `plays` must NOT be queried on new media (return API errors after deprecation).

### 2.4 Token Lifecycle & Rate Limits
- **Short-Lived Token:** Valid for **1 hour** after OAuth callback exchange.
- **Long-Lived Token:** Exchanged server-side (`GET https://graph.instagram.com/access_token?grant_type=ig_exchange_token&client_secret=...&access_token=...`), valid for **60 days**.
- **Token Refresh:** Refreshable via `GET https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=...` once at least **24 hours old** and **before expiry** (resets 60-day TTL). Expired tokens require re-authentication.
- **Rate Limits:**
  - Standard Graph API app ceiling: `200 × Number of Daily Active Users` calls per rolling **1-hour window**, monitored via `X-App-Usage` and `X-Business-Use-Case-Usage` response headers.
  - Insights and media pagination calls count toward quotas; requires caching, batching, and exponential backoff on error codes `4` / `17`.

### 2.5 What OAuth APIs CANNOT Provide
- **Not Available via Documented APIs:**
  - **Outbound user activity:** Posts the user *liked*, comments the user *wrote* on other people's posts, Reels/videos the user *watched*, saved posts list, or watch history.
  - **Screen time / Time spent on Instagram** (daily app usage minutes or viewing duration per Reel).
  - **Algorithmic Reel genres or most-watched creators.**
  - **Personal account data** (unless switched to Creator/Business).

---

## 3. Method B — Instagram Data Export ZIP Investigation

### 3.1 Export Acquisition & Variability
Users request their archive from **Instagram → Accounts Center → Your information and permissions → Download your information** and MUST select **JSON** format (not HTML).

**Critical Principle:** *Not all ZIP exports are identical.* Contents vary based on:
1. Whether the user exported **"All available information"** vs **"Some of your information"**.
2. Selected date range (e.g., "Last year" vs "All time").
3. Account age, region (GDPR/DMA vs non-EEA exports can include extra transparency files), and Meta schema revisions over time.

### 3.2 Documented / Observed JSON Structure Matrix

| Category / Folder | Typical File Paths | Data Contained | Availability Classification |
| :--- | :--- | :--- | :--- |
| **Profile** | `profile/profile_information.json` (or `personal_information/...`) | Username, name, bio, signup metadata (also email/phone — **must be stripped/ignored**) | **Confirmed Available** (when profile info selected) |
| **Published Posts** | `your_instagram_activity/content/posts_1.json` (`posts_2.json`, ...) | User's uploaded photo/video/carousel posts, timestamps, captions, media file references | **Confirmed Available** (when posts selected) |
| **Published Reels** | `your_instagram_activity/content/reels.json` or `content/reels/` | User's uploaded Reels metadata and timestamps | **Confirmed Available** (when Reels selected) |
| **Published Stories** | `your_instagram_activity/content/stories.json` | User's historical archived Stories metadata and upload timestamps | **Confirmed Available** (if user selected Stories / archive enabled) |
| **Likes Given** | `your_instagram_activity/likes/liked_posts.json`, `liked_comments.json` | Timestamps and target account/URL for posts and comments the user liked | **Confirmed Available** (when Likes selected) |
| **Comments Made** | `your_instagram_activity/comments/post_comments_1.json` (`reels_comments.json`) | Comments written by the user, target media owner, and timestamps | **Confirmed Available** (when Comments selected) |
| **Connections** | `followers_and_following/followers_1.json`, `following.json` | Follower/following handles and relationship timestamps | **Confirmed Available** (when Connections selected) |
| **Watch / View Logs** | `your_instagram_activity/logged_information/videos_watched.json` (or `ads_and_topics/...`) | Historical video/post view logs when exported | **Available with Restrictions / Unknown Schema Consistency** — Meta exports frequently omit passive views or limit watch logs depending on region/export version; **requires real-world archive testing** |
| **Ad / Topic Preferences** | `preferences/` / `ads_information/` (e.g. `ads_interests.json`, `recommended_topics`) | Inferred interest/topic labels assigned by Meta | **Available with Restrictions** — Presence and exact keys vary across Meta export versions; **requires real-world testing** |
| **Direct Messages** | `your_instagram_activity/messages/inbox/...` | Private DM threads and chat media | **Confirmed Present in Full Exports — INTENTIONALLY EXCLUDED by InstaWrapp** for user privacy |
| **Time Spent / Viewing Duration** | *Generally omitted* | Daily screen-time minutes or per-Reel watch seconds | **Not Available in Standard JSON Exports** (tracked locally inside mobile app "Your Activity", rarely exported in JSON) |

### 3.3 Known JSON Parsing Quirks in Meta Exports
1. **Multi-file sharding:** Large categories split across `*_1.json`, `*_2.json`, etc. Parsers must glob/pattern-match numbered chunks rather than assuming single filenames.
2. **UTF-8 / Latin-1 Mojibake:** Meta JSON exports historically encode UTF-8 strings using escaped `\u00xx` Latin-1 byte sequences (e.g., emojis and non-ASCII characters). Parsers must include a verified byte-decoding normalization step.
3. **Heterogeneous shapes:** Meta exports wrap records in varying top-level keys (`string_list_data`, `string_map_data`, `media`, or top-level arrays). Schema-tolerant Zod parsers with explicit versioned adapters are required.

---

## 4. Consolidated Capability Matrix (OAuth vs. ZIP vs. Unsupported)

| Metric / Capability | Method A (Official OAuth) | Method B (Data Export ZIP) | Combined Status |
| :--- | :--- | :--- | :--- |
| Total Posts Published | **Confirmed** (Business/Creator) | **Confirmed** (`posts_*.json`) | **Available** |
| Total Reels Published | **Confirmed** (Business/Creator; via `media_type` / product type) | **Confirmed** (`reels.json`) | **Available** |
| Total Stories Published | **Restricted** (live 24h window only) | **Confirmed** (`stories.json`, if archive enabled) | **Available via ZIP / Restricted via API** |
| Likes Received & Comments Received | **Confirmed** (`like_count`, `comments_count`, insights) | **Not Available** in export JSONs | **Available via OAuth Only** |
| Views & Reach | **Confirmed** (`views`, `reach` via Insights for Business/Creator) | **Not Available** | **Available via OAuth Only** |
| Likes Given & Comments Made | **Not Available** | **Confirmed** (`liked_posts.json`, `post_comments_*.json`) | **Available via ZIP Only** |
| Monthly / Day / Hour Posting Cadence | **Confirmed** (from media timestamps) | **Confirmed** (from export timestamps) | **Available** |
| Monthly / Day / Hour Engagement Cadence | **Not Available** (outbound timestamps missing) | **Confirmed** (from `liked_posts`, `post_comments` timestamps) | **Available via ZIP Only** |
| Reels Watched / Viewing History | **Not Available** | **Unknown / Inconsistent** (depends on `videos_watched.json` presence) | **Requires Real-World Export Verification** |
| Reel Genres / Topics | **Not Available** | **Restricted / Partial** (`ads_interests` / inferred topics if present, not per-Reel genre) | **Unavailable / Experimental** |
| Most-Watched Creators | **Not Available** | **Restricted** (only if `videos_watched.json` with author fields exists) | **Requires Additional Data / Verification** |
| Time Spent / Viewing Duration | **Not Available** | **Not Available** in standard JSON exports | **Unavailable (Requires Separately Authorized Source)** |
