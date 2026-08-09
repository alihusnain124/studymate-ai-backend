# StudyMate AI — API

NestJS backend for StudyMate AI, an AI-powered study-abroad visa & university application assistant. Handles auth, application tracking, consultant/student invitations, and the university/program catalog.

## Tech stack

- NestJS 10 + TypeORM (PostgreSQL)
- Redis + BullMQ (email queue, login OTP store)
- JWT auth via httpOnly cookies (access + refresh)
- Swagger/OpenAPI docs
- Anthropic SDK (AI features)

## Prerequisites

- Node.js 20+
- PostgreSQL
- Redis

## Setup

```bash
npm install
cp .env.example .env   # fill in DB / Redis / JWT / mail / Anthropic values
npm run migration:run
npm run seed            # optional: seed catalog data
npm run start:dev
```

API runs at `http://localhost:4000`, prefixed with `/api/v1` (see `API_PREFIX` / `API_VERSION`).

- Swagger docs: `http://localhost:4000/api/docs`
- Health check: `GET /api/v1/health`

### Environment variables

See `.env.example` for the full list. Key groups:

| Group | Variables |
|---|---|
| App | `NODE_ENV`, `PORT`, `API_PREFIX`, `API_VERSION`, `CORS_ORIGIN`, `FRONTEND_URL` |
| Throttling | `THROTTLE_TTL`, `THROTTLE_LIMIT` |
| Database | `DB_HOST`, `DB_PORT`, `DB_USERNAME`, `DB_PASSWORD`, `DB_DATABASE`, `DB_SYNCHRONIZE`, `DB_LOGGING` |
| Redis | `REDIS_HOST`, `REDIS_PORT` |
| JWT | `JWT_SECRET`, `JWT_EXPIRES_IN`, `JWT_REFRESH_SECRET`, `JWT_REFRESH_EXPIRES_IN` |
| Mail | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM` (blank in dev — emails are logged, not sent) |
| AI | `ANTHROPIC_API_KEY` |

## Scripts

| Command | Description |
|---|---|
| `npm run start:dev` | Start with watch mode |
| `npm run build` | Compile to `dist/` |
| `npm run start:prod` | Run compiled build |
| `npm run migration:generate` | Generate a migration from entity changes |
| `npm run migration:create` | Create an empty migration |
| `npm run migration:run` | Apply pending migrations |
| `npm run migration:revert` | Revert the last migration |
| `npm run seed` | Seed catalog data (countries/universities/programs) |

## Project structure

```
src/
  modules/      Feature modules: auth, users, applications, consultants,
                 invitations, countries, universities, programs, mail, health
  common/       Guards, filters, interceptors, decorators, shared entities
  config/       Typed config loaders + env validation schema
  database/     Data source, migrations, seed script
  redis/        Redis connection module
```

## Auth model

Access and refresh tokens are issued as httpOnly cookies — never returned in the response body. Roles: `student`, `consultant`, `admin`.
