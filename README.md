# Dear Christmas

A warm, responsive Christmas card postbox built with React, Vite, Neon, and Cloudflare Pages Functions.

## What it does

- Live countdown to December 25 in **Asia/Manila (UTC+8)**.
- Personalized card editor with live postcard preview, templates, colors, decorations, and typography.
- Optional Spotify track links with validated player previews; the soundtrack stays sealed with the message until unlocking.
- Persistent card creation with a unique card ID and shareable link.
- Case-insensitive recipient search that returns every matching sealed envelope without exposing its message.
- Automatic per-card unlocking at midnight on December 25 Philippine time, with an animated reveal.
- A clearly labeled sample-message preview that works without waiting for Christmas and never changes a real card’s unlock schedule.
- One-time in-website admin setup and login with a moderation list and confirmed message deletion.
- Template gallery with an instantly refreshing live design preview, tappable ornament shortcuts, post-send edit mode, random greetings, and celebration effects.
- Simplified star favicon and header logo with CSSP Local Student Council branding.
- Gentle snowfall plus a tap-to-start snowstorm, pointer-parallax artwork, animated ornaments, confetti, a visitor counter, optional generated music-box audio, and mobile navigation.
- Owner tokens protect card edits and deletes; authenticated admins can also moderate and delete messages. Search and card responses are validated and use parameterized database queries.

## Run locally

```bash
npm install
npm run dev
```

Open the preview at `http://localhost:5173`. The server binds to `0.0.0.0` so it also works in an embedded preview.

Without database credentials, the development server uses a persistent JSON store at `.data/dear-christmas.json`. This is only a local development fallback; it is ignored by Git. To use Neon locally, copy `.env.example` to `.env` and set `DATABASE_URL` to your Neon connection string, then restart the server. The API creates the required tables and index automatically.

```bash
npm run build
npm run preview
```

### Sample preview and admin moderation

Choose **Preview a sample message** in the hero to check a demo postcard immediately. It is a local, unsaved example—not a real card and not a way to bypass Christmas unlocking.

Open **Admin**. If no account exists, choose **Create admin account**, enter a username and a strong password (8–200 characters), and confirm it. The server stores a salted PBKDF2 password hash and a random session secret in the persistent JSON store or Neon—never in frontend code or environment variables. Setup becomes one-time after the account is created. Complete it immediately after deployment because the setup form is available until the first account exists. Admin sessions last eight hours and are kept in browser `sessionStorage`. The admin panel lists saved messages for moderation and asks for confirmation before deletion. Public search and locked-card responses remain private; administrator access is required to view the moderation list.

## Deploy to Cloudflare Pages

1. Create a Neon project and copy its connection string.
2. Build the site:

   ```bash
   npm run build
   ```

3. Deploy the `dist` folder and the included `functions` directory with Wrangler:

   ```bash
   npx wrangler pages deploy dist --project-name dear-christmas
   ```

4. In the Cloudflare Pages dashboard, open **Settings → Environment variables** and add `DATABASE_URL` (or `NEON_DATABASE_URL`) with the Neon connection string for Production and any preview environments you use. After deployment, open **Admin** in the website and complete the one-time admin setup; no admin environment variables are needed.
5. Redeploy after adding the variable. The Pages Function at `functions/api/[[path]].js` serves `/api/*`; static assets are served by Pages.

The Neon driver uses HTTPS queries rather than persistent WebSocket connections, so it works in the Pages Functions runtime. Never commit the connection string or owner tokens.

You can also validate the Functions bundle without deploying:

```bash
npx wrangler pages functions build functions --outdir /tmp/dear-christmas-functions
```

## API

| Method | Route | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Storage and Christmas-date health check |
| `POST` | `/api/cards` | Validate and save a card; returns an owner token once |
| `GET` | `/api/admin/status` | Check whether the one-time admin account has been created |
| `POST` | `/api/admin/setup` | Create the first admin account and start a session |
| `POST` | `/api/admin/login` | Exchange admin credentials for a short-lived session token |
| `GET` | `/api/admin/cards` | List saved messages for an authenticated admin |
| `GET` | `/api/cards?recipient=NAME` | Case-insensitive sealed-envelope search |
| `GET` | `/api/cards/:id` | Read a card only after unlock, or with its owner token |
| `PATCH` | `/api/cards/:id` | Edit with `X-Owner-Token` |
| `DELETE` | `/api/cards/:id` | Delete with `X-Owner-Token` or `X-Admin-Token` |
| `POST` | `/api/visitors` | Record a unique browser visitor ID |
| `GET` | `/api/stats` | Card and visitor counts |

A locked detail request returns HTTP `423` with envelope metadata and no message. A card created after Christmas Day is scheduled for the following year; a card created on Christmas Day opens immediately. The server calculates `unlock_at` from the actual creation date and Philippine timezone—clients cannot supply an unlock date.

The optional `spotifyUrl` field accepts Spotify track URLs (including localized and shared tracking-query URLs), normalizes them to `https://open.spotify.com/track/{id}`, and rejects other Spotify content types or lookalike domains. The player uses Spotify's embed and oEmbed endpoints for the preview. Public search and locked-detail responses omit both `message` and `spotifyUrl`; an unlocked detail response includes them, and the owner can preview their own card before unlocking. Neon automatically adds the `spotify_url` column when the schema is initialized. The local JSON fallback persists the same field.

## Tests

```bash
npm test
npm run build
```

The tests cover the Philippine-time boundary, yearly unlock scheduling, case-insensitive names, input validation, Spotify URL normalization and editing, locked-message/soundtrack privacy, and admin authentication/authorization.
