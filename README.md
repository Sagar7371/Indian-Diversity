# Indian Culture Explorer — 28 States Edition

A responsive React + Vite college-project interface for exploring India's cultural diversity.

## Run
```bash
npm install
npm run dev
```

## Highlights
- All 28 Indian states included in the States section.
- Search by state, region, language, food, art, dance, etc.
- Regional filters.
- Click any state for a full cultural profile modal.
- Each state has a dedicated image URL and diversity fields.
- Gallery, quiz, cultural layers, unity-in-diversity section and sources area.

Images are loaded from public image URLs so the project stays lightweight. An internet connection is recommended for images and Google Fonts.

## Bharat AI (optional backend)

The Bharat AI workspace is available from the main navigation or at `/bharat-ai`. Its existing chat supports India-focused cultural questions as well as general knowledge, coding, writing, study help, translation and follow-up questions. Guest chat history stays in the browser and is sent with each chat request; signed-in conversation history is also stored on the server. The API key is used only by the backend. If it is not configured, the chat shows a setup message instead of returning a mock answer.

1. Copy `.env.example` to `.env` and set `AI_API_KEY` to a key for an OpenAI-compatible chat-completions provider. The default is OpenAI's `gpt-4o-mini` at `https://api.openai.com/v1`; set `AI_BASE_URL` and `AI_MODEL` to use another compatible provider/model. Keep the key in the backend `.env` only—never use a `VITE_` prefix for secrets. Add `JWT_SECRET` (at least 32 random characters) and `MONGO_URI` if you want account and activity persistence.
2. For inline Google web/image result cards, also set `GOOGLE_SEARCH_API_KEY` and `GOOGLE_SEARCH_ENGINE_ID`. Without these, search prompts still get a direct Google results link in the chat. Google currently limits Custom Search JSON API access to existing customers; see [Google's API availability and migration notice](https://developers.google.com/custom-search/v1/overview).
3. Install packages with `npm install`.
4. Start the API with `npm run server` in one terminal, and the frontend with `npm run dev` in a second terminal.

Guest chat history is kept in the browser. Sign-in and account persistence require MongoDB and `JWT_SECRET`. AI tools require a configured provider key. The API exposes `POST /api/ai/chat`, `POST /api/ai/search`, `GET /api/ai/recommendations`, `POST /api/ai/analyze-image`, `POST /api/ai/generate-quiz`, `POST /api/ai/quiz/submit`, `POST /api/ai/explain`, `POST /api/ai/journey/start`, `POST /api/ai/journey/next`, `POST /api/ai/journey/explore`, `GET /api/ai/journey`, `POST /api/ai/compare`, and `POST /api/ai/story`. Authenticated conversation history is available at `/api/ai/conversations`. Image uploads are limited to 5 MB and JPG/PNG/WEBP. AI routes are rate-limited. In production, set `VITE_API_BASE_URL` to the deployed backend origin.

## Premium promotional checkout and content

- Select Premium and a monthly or yearly billing cycle. Enter `SAGAR1409` and click **Apply** (or **Activate Premium · ₹0**). Sign in if prompted; the pending checkout resumes automatically.
- The Express membership checkout validates the code, records a ₹0 promotional redemption, and activates the signed-in user's membership in MongoDB. No Razorpay credentials are needed for this promotional checkout. Regular paid checkout still uses Razorpay.
- Premium access lasts for the selected billing period. Redeeming again while Premium or Elite is already active does not shorten, extend, or downgrade the existing membership.
- For future content, sign into the existing admin portal (`/admin`), open **Website Settings**, add the key `premium.content`, and enter a JSON array such as:

```json
[
  {
    "title": "Exclusive Heritage Guide",
    "description": "Add the full premium content here.",
    "url": "/museum"
  }
]
```

  The optional `url` must be an internal path or HTTPS link. Save website settings. Active Premium and Elite members will see the updated content in the **Premium** tab of their member dashboard. The content API requires a verified, active membership; use `[]` to clear the collection.
- Deploy both the current frontend and backend, using the same configured membership database and JWT secret. The frontend's `VITE_API_BASE_URL` must point to the current backend origin (or remain unset for same-origin production routing). `GET /api/health` should report a connected database. If the checkout API is missing, redeploy the backend rather than trusting a frontend-only success state.

Run the membership API regression test with `node --test tests/membership-promo.test.js`.

### Local checkout troubleshooting

`npm run dev` now starts the Express API in watch mode and Vite together. It always uses the local backend origin for development and refuses to start against an outdated API. Stop a previously detached backend once, if the startup script reports one. On Windows PowerShell use `netstat -ano | findstr :5000`, verify the listening PID belongs to this project's Node backend, then run `Stop-Process -Id <PID>`. Restart with `npm run dev`. Check `http://localhost:5000/api/health` for `membershipApiVersion: 2` and a connected database. Production builds are unaffected.


## Premium India Experience Dashboard (Crown)

Active Premium and Elite members enter the protected dashboard through the existing Crown membership page. All ten dedicated experience views use `/member?section=premium&experience=…`; existing checkout, membership access checks, public pages and administrator-published premium content remain in place. The dashboard is lazy-loaded and the catalogue is delivered by an authenticated API, not included as a public frontend data file.

- **AR Heritage Explorer:** interactive original architectural schematics; optional camera screen-space overlay on supported secure browsers. This is not world-tracked WebXR or a measured 3D scan.
- **Audio Heritage Guide:** short and detailed Hindi/English transcripts and device speech synthesis with play/pause/resume/stop. Only installed matching voices are offered; duration is an estimate, and text is always available.
- **Village Tourism / Hidden Gems / Textile Finder / Journeys / Artisans:** curated reference-linked starter catalogue with search and applicable filters, saved entries, maps, photographic discovery and details. Textile comparison, random filtered gem recommendation and selectable journey stops are implemented. Prices, availability, named artisan profiles and bookings are not fabricated; travel and workshop arrangements must be verified.
- **Then vs Now:** two dated, credited Wikimedia Commons photograph pairs with reveal slider and source links.
- **Safety Center:** official emergency information, explicit location permission, Overpass/OpenStreetMap nearby hospital and police queries, map directions, and account-backed checklist. Live weather and road-warning feeds are not integrated; direct links to official services are provided. Map records are not emergency availability checks.
- **India Travel Community:** account-backed public profiles, posts, optional photographs (JPEG/PNG/WebP, up to 1 MB), comments, likes, saved posts, owner edit/delete and reports; administrator report queue, hide/restore. No sample community activity is seeded. Uploaded photos may contain embedded metadata; share only photos you have permission to publish.
- **Saved Experiences / My Activity:** private MongoDB account state; the catalogue, activity, saved items, community and images require server-verified active membership. Moderator endpoints additionally enforce the admin role.

No new secret or paid provider is required beyond the existing database and JWT configuration. External Commons images, OpenStreetMap/Overpass and device speech/camera support may be unavailable on some networks or browsers; the UI shows relevant limitations and source links. For production-scale use, verify all catalogue coverage and imagery, add additional reviewed records and an image storage/moderation strategy, and integrate validated live providers where required.

Development: after pulling the updated branch, stop the old frontend/backend processes and run the normal project development command. An outdated running backend does not have the new `/api/premium` routes. Integration tests with mocked persistence: `node --test --test-force-exit tests/membership-promo.test.js tests/premium-experiences.test.js` (Node 22+).

## Personal Travel Passport (Premium)

Crown → Premium Dashboard → **Personal Travel Passport** opens the eleventh experience at `/member?section=premium&experience=passport`. Its eight sections contain the personalized virtual cover, 36 original regional stamp graphics, an interactive map, achievements/XP, private travel timeline, wishlist, curated themed collections, and statistics. Existing state profiles and map focus have a Mark as visited shortcut; the Travel Guide accepts a prefilled destination from a wishlist and still requires selecting a geocoding suggestion.

The Passport, PassportVisit and PassportWish MongoDB models are separate owner-scoped documents. Each visit may include an optional private photo (JPEG/PNG/WebP, maximum 1 MB); API endpoints are guarded by existing active Premium/Elite membership and check ownership for every edit, delete and photo. Only region/date/optional visit details and a location-check timestamp are stored, not precise check-in coordinates. The app does not collect real passport or government identity numbers. No separate travel journal datastore was present in the inspected project; the passport timeline is the private travel journal for passport visits.

The primary 36 regional stamps represent all 28 states and 8 union territories. Stamps, statistics, levels, achievements and XP are derived on every snapshot, so repeated visits never create extra regional stamps, and deleting a final visit revokes the associated stamp and dependent milestones. City names are normalized and deduplicated within a region; self-reported free-form city labels cannot be independently verified. Heritage and themed collection credit is awarded only for curated destination IDs selected on a recorded visit. The current themed collections cover 20 UNESCO-linked destinations/components across six overlapping curated sets, not an exhaustive national inventory. The product's six-zone grouping includes Himalayan regions in North India except Arunachal Pradesh and Sikkim (Northeast); islands and Puducherry are grouped with South for this feature.

The existing `@svg-maps/india` package has legacy boundaries: its Jammu and Kashmir shape also represents Ladakh, and it has separate Dadra & Nagar Haveli / Daman & Diu shapes. Passport uses a shared-shape/mixed-status legend and a complete 36-region selector instead of inventing boundaries; the underlying legacy geometry is not a legal map. Individual region progress and stamps remain separate and correct.

Optional geolocation requests consent once, then reverse-geocodes using the existing server-side OpenStreetMap/Nominatim queue. Confirming a matched region/date uses a short-lived signed check-in credential scoped to that user; this is not fraud-proof travel verification. Manual recording remains available when permissions or the provider fail. Share summary generates a local 1080×1920 PNG or single-page PDF containing chosen badges/stamps, map and totals. Display name is opt-in, private notes/photos/dates/identifiers are excluded, and no public URL is created. Web Share support depends on the device; downloads are available without it.

After pulling, restart your development processes so the local backend reports `passportApiVersion:1` in `/api/health`. The dev launcher rejects older stale APIs. Test with:
`node --test --test-force-exit tests/membership-promo.test.js tests/premium-experiences.test.js tests/passport.test.js`.
API tests use mocked database models and geocoder; use a configured MongoDB deployment and supported browser for real-device geolocation, canvas export and visual checks.

### Production database and account readiness

Configure the existing MongoDB Atlas connection string as the server-only `MONGO_URI` (or `MONGODB_URI` if that is the integration's existing variable name) in the Vercel project's Production environment, with the intended database name. Do not expose it as a `VITE_*` variable or commit it. Keep the existing strong `JWT_SECRET` (32+ characters) to preserve signed-in sessions. If deploying a new environment, configure a unique random secret using the hosting service's secret settings. Set `CLIENT_URL` to any separate frontend origin; same-origin HTTPS Vercel requests work without it.

Redeploy after configuring server environment variables. Check `GET /api/health`: `database: "connected"` and `accountAuth: "configured"` are required for account login and Premium Passport persistence. A database status of `not-configured` means no URI is available to the backend; `invalid-config` means the URI does not start with a MongoDB scheme; `unavailable` means the configured connection failed. Inspect private server logs and confirm the database user, cluster and network access settings without exposing credentials. The backend shares its initial connection across concurrent requests and retries a failed connection after a short cooldown. Protected requests return a retryable 503 instead of silently losing account data while disconnected.

Run `node --test --test-force-exit tests/database.test.js tests/membership-promo.test.js tests/premium-experiences.test.js tests/passport.test.js` for the mocked backend regression suite. No test database or alternate user store is substituted in production.
