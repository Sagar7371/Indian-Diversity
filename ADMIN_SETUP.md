# Indian Diversity Admin Portal setup

## Admin dashboard
Open `/admin` on the website. The dashboard includes overview metrics, festival/state/food/dance/culture CMS, registered-user listing, website settings, and an audit trail.

## Backend environment variables
Set these on the backend host (Render) and in the project-root local `.env` for development:

- `MONGO_URI`: MongoDB Atlas connection string.
- `JWT_SECRET`: a random secret with at least 32 characters.
- `ADMIN_EMAIL`: the administrator sign-in email.
- `ADMIN_PASSWORD`: the administrator password (at least 12 characters).
- `CLIENT_URL`: the frontend origin, for example `https://indian-diversity.vercel.app`.

Do not commit real credentials or API keys to GitHub.

## Frontend environment
Set `VITE_API_BASE_URL` in Vercel to the backend service's public base URL, without a trailing slash (for example, your Render web-service URL). Redeploy the frontend after changing this value. The same variable can be set in the local `.env` file to use the hosted backend while developing.

## Local development
Start the backend with `npm run server`, then start the frontend with `npm run dev`. Visit `http://localhost:5173/admin`.

## Security
Admin login is checked against the backend-only `ADMIN_EMAIL` and `ADMIN_PASSWORD` values. The API issues an eight-hour JWT and checks the user's database role on every protected request. Keep the backend environment private and use HTTPS in production.
