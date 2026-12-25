<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, run `npx --no-install next internal agent-feedback-instructions` once from the directory whose `package.json` declares `next` without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->

## Commands (`frontend/`, `pnpm@12.3.4`)
- Dev: `pnpm dev` (`next dev`)
- Build: `pnpm build` (`next build`)
- Start: `pnpm start` (`next start`)
- Lint: `pnpm lint` (`eslint`)

## Structure
- `app/`: Next.js App Router routes, layouts, and global styles (`layout.tsx`, `page.tsx`, `globals.css`)
- `public/`: Static assets (SVGs)
- Root config: `next.config.ts` (Turbopack + Tailwind CSS v4), `tsconfig.json` (`strict: true`, `@/*` -> `./*`), `eslint.config.mjs`

## Code Rules
- Components: `PascalCase`. Variables and functions: `camelCase`.
- Function names start with a verb (e.g., `getProducts`, `handleSubmit`).
- One component per file.
- No `any` type.

## Form Placeholders
- Use instructional placeholders everywhere instead of example values.
- Do not use sample/dummy data in placeholders (e.g., avoid `"John Doe"`, `"john@example.com"`, `"9876543210"`).
- Write clear prompt-style placeholders describing what to enter (e.g., `"Enter full name"`, `"Enter mobile number"`, `"Enter email address"`).

## State Management & API Calls
- Use Redux for state management and API calls.
- Use Redux Thunk (e.g., `createAsyncThunk` or thunk actions) for all asynchronous API requests; do not call API endpoints directly inside components.
- Manage request lifecycle states (`loading`, `error`, `data`) in Redux slices and dispatch thunks from components using typed `dispatch` and `selector` hooks.

## Progress Tracking
- After completing each slice, update `frontend/progress.md`: move the completed item from `## Next` to `## Done`, and record any architectural choices or issues under `## Decisions made` or `## Known problems`.

## API feedback (Sonner toasts)

Every API call must give the user clear feedback using `sonner`. Do not use `alert()` or other toast libraries.

### Setup
- Mount `<Toaster position="top-right" richColors closeButton />` once, in `app/layout.tsx`.
- Call `toast` only from client code. Server Actions and route handlers return a result, and the client shows the toast.

### When to show a toast
- Create, update, delete, login, logout and other user actions: show both success and error.
- Data loading (GET): show errors only, so page loads and refetches are not noisy.
- Prefer `toast.promise` for user actions, so there is a loading state.
- Show one toast per failure. Do not repeat it in both the API helper and the component.

### Messages
- Success messages name the action: "Token created", not "Success".
- Error messages say what failed and what to do next: "Could not create token. Please try again."
- Show the server's message only for 4xx errors, when it is written for users.
- Never show stack traces, raw JSON, status codes or 5xx error details.
- Network failure: "Cannot reach the server. Check your connection."
- 401: "Your session has expired. Please log in again."
- 403: "You do not have permission to do this."

### Errors
- `fetch` does not throw on 4xx or 5xx, so always check `res.ok`.
- Never swallow an error in an empty `catch`.
- Disable the submit button while the request is running.
