Testing and CI setup

Prerequisites
- Node.js 18+ (recommend 18.x or 20.x LTS)
- npm (comes with Node)
- On Windows: run in an elevated PowerShell if you encounter EPERM on spawn. Prefer using PowerShell Core or Git Bash when available.

Backend (run from `backend` folder)
1. Install deps:

```powershell
cd backend
npm ci
```

2. Generate Prisma client (postinstall should do this automatically):

```powershell
npm run prisma:generate
```

3. Run all tests (Node's built-in test runner):

```powershell
# run all tests
npm test

# run unit tests only
npm run test:unit

# run integration tests
npm run test:integration

# run reward/discipline related tests
npm run test:reward-discipline
```

Troubleshooting EPERM / spawn errors on Windows
- Ensure antivirus is not locking Node/temporary files.
- Try running PowerShell as Administrator.
- If using WSL, prefer running tests inside WSL where file permissions behave like Linux.
- As temporary workaround, set environment variable to avoid spawning external processes in tests (project-specific):
  - `set NODE_OPTIONS=--no-experimental-fetch` (if tests rely on fetch polyfills causing child process spawn)

CI tips
- Use Node 18.x or 20.x runner images.
- Run `npm ci` and `npm run prisma:generate` before tests.
- Use `--maxWorkers=50%` for large test suites if running in parallel causes DB connection exhaustion.

Frontend (run from `frontend` folder)
1. Install deps:

```powershell
cd frontend
npm ci
```

2. Run dev server:

```powershell
npm run dev
```

If `npm run dev` fails with exit code 1, inspect terminal output. Common fixes:
- Ensure correct Node version and `pnpm`/`npm` used matching project lockfile.
- Remove stale `node_modules` and reinstall.
- On Windows, long path issues may cause esbuild to fail; enable long paths or run in shorter path.

Additional notes
- Tests expect local Postgres or test DB configured via `.env` in `backend` pointing to a test database. Use `DATABASE_URL` for a dedicated test DB to avoid affecting dev data.
- Migration should be applied in a disposable test DB before running integration tests.
