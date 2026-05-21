# Music Dashboard

Music Dashboard is a React + Express application for searching music, enriching Spotify results with YouTube data, calculating an internal track score, and sharing rich music previews into the companion Instant Messenger project.

The project is built as a backend orchestration demo: the browser calls only the Music Dashboard backend, while Spotify, YouTube, and Instant Messenger are called from the server side.

## What It Demonstrates

- Spotify Web API search with client-credentials authentication.
- YouTube Data API matching for official video results and view counts.
- A custom scoring algorithm that combines multiple external signals.
- Graceful fallback when YouTube data is unavailable.
- Share-to-chat integration through an authenticated Instant Messenger bot.
- Structured webhook metadata for rich music preview cards in chat.
- Integration health checks, live audit logs, and prepared failure demos.
- Frontend search history backed by the dashboard API.
- TypeScript tests for scoring and integration log behavior.

## Current Architecture

```text
Music Dashboard Frontend
  React + Vite
  Search UI, score cards, inline YouTube player, share modal
  Integration flow panel, audit log, Bad Request Lab

Music Dashboard Backend
  Express + TypeScript
  /api/search -> Spotify + YouTube + scoring
  /api/share -> Instant Messenger webhook through bot JWT
  /api/integrations -> health, logs, demo request runner

Instant Messenger
  Separate companion app in ../instant-messenger
  Receives /api/integrations/webhook
  Broadcasts message:new over Socket.io
  Renders rich music metadata in chat
```

## Real Data Flow

```text
User
  -> Music Dashboard frontend
  -> GET /api/search?q=...
  -> Music Dashboard backend
  -> Spotify Web API
  -> YouTube Data API
  -> score calculation
  -> POST /api/share
  -> Instant Messenger /api/integrations/webhook
  -> SQLite message in Instant Messenger
  -> Socket.io message:new
  -> chat users see a rich music preview
```

## Features

### Search And Scoring

- Searches Spotify tracks by query.
- For every Spotify track, attempts a YouTube video match.
- Calculates a final `0-100` score for each track.
- Sorts results by score before returning them to the frontend.
- Keeps Spotify results visible even if YouTube lookup fails.
- Shows `youtubeUnavailable` in the result when YouTube data could not be loaded.

### Score Formula

```text
Final score =
  Spotify popularity * 40%
  + YouTube view score * 30%
  + release recency boost
  + match quality * 15%
```

Score components:

- `Spotify popularity`: Spotify's own `0-100` popularity metric, weighted to max `40` points.
- `YouTube view score`: logarithmic scale, weighted to max `30` points.
- `Release recency boost`: max `15` points for recent releases.
- `Match quality`: query/title/artist match quality, weighted to max `15` points.

YouTube view score uses this normalized logarithmic scale:

```text
100K views -> 0
1M views   -> 50
10M views  -> 100
```

### Sharing To Instant Messenger

- Loads channel list from the Instant Messenger backend.
- Uses a bot account configured in backend `.env`.
- Stores/reuses a cached bot JWT in `.bot-session.json`.
- Posts rich Markdown content plus structured metadata.
- Instant Messenger can render title, artist, album art, score, Spotify URL, YouTube URL, and scoring details.

### Demo And Debug Tools

- Integration flow panel shows the current step: Spotify, YouTube, scoring, share, Messenger.
- Audit log records Spotify, YouTube, dashboard, and Messenger events.
- Health endpoint reports missing credentials and Messenger status.
- Bad Request Lab contains prepared requests for validation/auth/quota/fallback explanations.

### Favorites, History, And Playlists

- Favorites can be saved from track cards through `/api/favorites`.
- Search history is recorded through `/api/search/history` and shown in the frontend.
- Playlist search exists as an API endpoint through `/api/search/playlists`.
- Favorites and search history are currently in-memory, so they reset when the backend restarts.

## Tech Stack

### Frontend

- React 18
- TypeScript
- Vite
- CSS modules via plain CSS files
- Native `fetch` API client

### Backend

- Node.js
- Express
- TypeScript
- Axios
- Vitest
- dotenv

### External APIs

- Spotify Web API
- YouTube Data API v3
- Instant Messenger REST API + Socket.io broadcast on the companion app

## Project Structure

```text
music-dashboard/
  README.md
  .gitignore
  backend/
    .env.example
    package.json
    tsconfig.json
    vitest.config.ts
    src/
      server.ts
      routes/
        search.ts
        share.ts
        channels.ts
        favorites.ts
        history.ts
        integrations.ts
      services/
        spotify.service.ts
        youtube.service.ts
        playlist.service.ts
        messenger.service.ts
        integration-log.service.ts
        demo-request.service.ts
        http-retry.service.ts
        __tests__/
  frontend/
    .env.example
    package.json
    vite.config.ts
    src/
      App.tsx
      services/api.ts
      components/
      types.ts
```

## Setup

### Requirements

- Node.js 18+
- npm 9+
- Spotify Developer app credentials
- YouTube Data API key
- Running Instant Messenger backend if you want channel loading and sharing

### Backend

```bash
cd music-dashboard/backend
npm install
cp .env.example .env
```

Edit `backend/.env`:

```env
PORT=3001

SPOTIFY_CLIENT_ID=your_spotify_client_id
SPOTIFY_CLIENT_SECRET=your_spotify_client_secret
YOUTUBE_API_KEY=your_youtube_api_key

MESSENGER_URL=http://localhost:4000
MESSENGER_BOT_EMAIL=musicbot@dashboard.local
MESSENGER_BOT_PASSWORD=MusicBot1!

FRONTEND_URL=http://localhost:5174
```

Start the backend:

```bash
npm run dev
```

The backend runs on:

```text
http://localhost:3001
```

### Frontend

```bash
cd music-dashboard/frontend
npm install
cp .env.example .env.development
```

Default frontend config:

```env
VITE_API_URL=http://localhost:3001/api
```

Start the frontend:

```bash
npm run dev
```

The frontend runs on:

```text
http://localhost:5174
```

Vite also proxies `/api` to `http://localhost:3001`, so local development works even without `VITE_API_URL`.

## Useful Scripts

Backend:

```bash
cd music-dashboard/backend
npm run dev
npm run build
npm test
npm start
```

Frontend:

```bash
cd music-dashboard/frontend
npm run dev
npm run build
npm run preview
```

## API Endpoints

### Search

```text
GET /api/search?q=<query>
GET /api/search/playlists?q=<query>
```

### Favorites And History

```text
GET    /api/favorites
POST   /api/favorites/add
DELETE /api/favorites/:trackId

GET  /api/search/history
POST /api/search/history
GET  /api/search/history/trending
```

### Instant Messenger Integration

```text
GET  /api/channels
POST /api/share
```

### Observability And Demo

```text
GET  /api/health
GET  /api/integrations/health
GET  /api/integrations/logs
GET  /api/integrations/demo-requests
POST /api/integrations/demo-requests/:id/run
```

## Validation And Fallback Behavior

- `GET /api/search` without `q` returns `400`.
- `POST /api/share` without `track` or `channelId` returns `400`.
- Missing Spotify credentials fail before Spotify calls can run.
- Missing YouTube API key marks YouTube lookup unavailable for affected results.
- Messenger `401` triggers one bot re-login attempt before failing the request.
- HTTP retry logic handles selected transient statuses: `429`, `502`, `503`, `504`.

## Tests

Current backend tests cover:

- Scoring formula and YouTube logarithmic normalization.
- Integration log ordering, duration updates, max-size trimming, and reset behavior.

Run:

```bash
cd music-dashboard/backend
npm test
```

Build both apps:

```bash
cd music-dashboard/backend
npm run build

cd ../frontend
npm run build
```
## Known Limits

- Favorites and search history are in-memory in the Music Dashboard backend.
- The dashboard depends on valid Spotify and YouTube credentials for full search enrichment.
- Sharing requires the Instant Messenger backend to be running and the bot credentials to match its configured bot account.
- Some Bad Request Lab scenarios call real external APIs, so exact responses can depend on network, quota, and provider behavior.