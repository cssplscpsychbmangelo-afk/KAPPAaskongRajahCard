# Dear Christmas

A warm, responsive Christmas card postbox built with React, Vite, Neon, and Cloudflare Pages Functions.

## What it does

- Live countdown to December 25 in **Asia/Manila (UTC+8)**.
- Personalized card editor with live postcard preview, templates, colors, decorations, and typography.
- Persistent card creation with a unique card ID and shareable link.
- Case-insensitive recipient search that returns every matching sealed envelope without exposing its message.
- Automatic per-card unlocking at midnight on December 25 Philippine time, with an animated reveal.
- Template gallery with an instantly refreshing live design preview, tappable ornament shortcuts, post-send edit mode, random greetings, and celebration effects.
- Custom Dear Christmas logo and CSSP Local Student Council branding.
- Gentle snowfall plus a tap-to-start snowstorm, pointer-parallax artwork, animated ornaments, confetti, a visitor counter, optional generated music-box audio, and mobile navigation.
- Owner tokens protect card edits and deletes. Search and card responses are validated and use parameterized database queries.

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

4. In the Cloudflare Pages dashboard, open **Settings → Environment variables** and add `DATABASE_URL` (or `NEON_DATABASE_URL`) with the Neon connection string. Add it for Production and any preview environments you use.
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
| `GET` | `/api/cards?recipient=NAME` | Case-insensitive sealed-envelope search |
| `GET` | `/api/cards/:id` | Read a card only after unlock, or with its owner token |
| `PATCH` | `/api/cards/:id` | Edit with `X-Owner-Token` |
| `DELETE` | `/api/cards/:id` | Delete with `X-Owner-Token` |
| `POST` | `/api/visitors` | Record a unique browser visitor ID |
| `GET` | `/api/stats` | Card and visitor counts |

A locked detail request returns HTTP `423` with envelope metadata and no message. A card created after Christmas Day is scheduled for the following year; a card created on Christmas Day opens immediately. The server calculates `unlock_at` from the actual creation date and Philippine timezone—clients cannot supply an unlock date.

## Tests

```bash
npm test
npm run build
```

The tests cover the Philippine-time boundary, yearly unlock scheduling, case-insensitive names, input validation, and locked-message privacy.
