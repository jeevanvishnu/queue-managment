 # Backend Guidelines

## Commands (`backend/package.json`)
- Dev: `npm run dev` (`cross-env NODE_ENV=development nodemon --watch src --ext ts --exec ts-node src/server.ts`)
- Build: `npm run build` (`tsc`)
- Start: `npm run start` (`cross-env NODE_ENV=production node dist/server.js`)
- Lint: no `lint` script defined in `package.json` (`prettier` is installed in `devDependencies`; format with `npx prettier --write .`)

## Folder Structure & Responsibilities (`backend/src/`)
- `src/config/`: support files (db, swagger)
- `src/models/`: schemas only
- `src/repositories/`: database operations only
- `src/service/`: business logic only
- `src/controllers/`: HTTP request and response only
- `src/routes/`: route definitions
- `src/app.ts`: all Express setup (middleware, routes)
- `src/server.ts`: database connection and server start

## Database & ORM
- Database: Neon Postgres
- ORM: Drizzle ORM

## Architecture & Coding Rules
- Layer order: `controller -> service -> repository -> model`. Controllers must never talk to the database directly.
- Naming: functions start with a verb (e.g., `getUser`, `createOrder`); files in `camelCase`; classes in `PascalCase`.
- Types: never use the `any` type.
- Formatting: format code with Prettier.
- Logging: use `morgan` for HTTP logs and `logger` for app logs. Never use `console.log`.
- WebSocket: use for real-time updates only.
- Password hashing: use `bcrypt`.
- Validation: use `zod`.
- Endpoints: every endpoint must use `try/catch` or error middleware, return appropriate status codes (`400`, `401`, `404`, `409`, `500`), and include updated Swagger docs.
- Progress tracking: after completing each task, update `progress.md`: move the finished slice to Done and note any decisions or problems.
