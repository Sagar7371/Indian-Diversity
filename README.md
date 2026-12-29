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
