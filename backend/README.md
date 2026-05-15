# Pulseboard Backend

Express, Clerk, Drizzle, PostgreSQL, and Socket.IO backend for creating polls and collecting real-time votes.

## Environment

Create `.env` from `.env.example`.

```env
PORT=3000
NODE_ENV=production
CORS_ORIGINS=https://your-frontend.example
DATABASE_URL=postgresql://user:password@host:5432/database
CLERK_PUBLISHABLE_KEY=pk_live_replace_me
CLERK_SECRET_KEY=sk_live_replace_me
```

`NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` is also accepted as a fallback for local development, but production should provide `CLERK_PUBLISHABLE_KEY`.

## Scripts

```bash
pnpm run build
pnpm run start
pnpm run dev
pnpm run db:migrate
```

## Routes

- `GET /health`
- `POST /auth/create-user`
- `GET /auth/get-me`
- `GET /poll`
- `GET /poll/mine`
- `POST /poll/create`
- `GET /poll/:slug`
- `POST /poll/:slug/vote`
- `PATCH /poll/:slug/publish`
- `DELETE /poll/:slug`

Authenticated routes require Clerk auth. Vote updates emit the `vote-updated` Socket.IO event.
