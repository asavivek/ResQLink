# Live AWS Integration Readiness Report

## 1. Root Cause of Mock Mode (`RSQ9241` Incident)

1. `.github/workflows/deploy.yml` ran `npm run build` with **no `env:` block**, leaving `VITE_API_URL`, `VITE_AWS_REGION`, `VITE_COGNITO_USER_POOL_ID`, `VITE_COGNITO_CLIENT_ID`, and `VITE_USE_MOCKS` undefined in production.
2. `src/services/authService.js` evaluated `!hasCognitoConfig` as `true`, silently forcing `isMockAuthMode = true`.
3. Every emergency submission therefore executed `mockEmergencyStore.createForCitizen()`, generating client-side random ID `RSQ9241` with zero Fetch/XHR network calls.

## 2. Files Modified & Created

- **Modified:**
  - `.github/workflows/deploy.yml` — Added `VITE_*` repository variable injection and fail-fast validation before `npm run build`.
  - `src/services/authService.js` — Added `getLiveConfigErrors()`, `isExplicitMockMode`, and prevented silent mock fallback when `VITE_USE_MOCKS === 'false'`.
  - `src/services/api.js` — Rejects with clear `CONFIG_ERROR` when `VITE_USE_MOCKS === 'false'` and `VITE_API_URL` is missing.
- **Created:**
  - `src/tests/liveConfig.test.js` — 4 tests verifying live-mode guards, missing-var diagnostics, live error propagation, and live response mapping.
  - `docs/LIVE_AWS_FRONTEND_CONFIGURATION.md`
  - `docs/LIVE_AWS_INTEGRATION_READINESS.md`

## 3. Readiness Status Table

| Item | Status | Notes |
|------|--------|-------|
| Root cause identified | **PASS** | Missing `VITE_*` vars in `.github/workflows/deploy.yml` |
| Silent mock fallback in live mode | **PASS** | Disabled when `VITE_USE_MOCKS=false` |
| GitHub Actions fail-fast validation | **PASS** | Fails build if `VITE_USE_MOCKS` or live AWS vars are missing |
| Missing `VITE_API_URL` handling | **PASS** | Rejects cleanly with `CONFIG_ERROR` |
| GitHub Pages base path (`/ResQLink/`) | **PASS** | Preserved in `vite.config.js` |
| API Gateway path alignment | **WARNING** | Verify `POST /emergency` vs `/emergencies` and `POST /assign-volunteer` vs `/coordinator/emergencies/{id}/assign` |
| Remaining portal read/update APIs | **WARNING** | Citizen reads, volunteer profile/list/status, coordinator dashboard/alerts/resources/analytics, admin, notifications, uploads not yet in `backend/` |
| Automated tests & build | **PASS** | Backend: `79 passed`; Frontend: `13/13 files, 60/60 tests passed` (Vitest `--maxWorkers=1`) |
| Live AWS end-to-end | **NOT VERIFIED** | Requires manual configuration of GitHub Variables + workflow re-run |

## 4. Remaining Manual Configuration Steps

1. Set the 5 GitHub repository variables (`VITE_USE_MOCKS`, `VITE_API_URL`, `VITE_AWS_REGION`, `VITE_COGNITO_USER_POOL_ID`, `VITE_COGNITO_CLIENT_ID`) in **Settings → Secrets and variables → Actions → Variables**.
2. Align API Gateway `ub0qisy40j` route paths with frontend paths (`POST /emergencies`, `POST /volunteers`, `/coordinator/*`, `/volunteer/assignments/*`).
3. Commit and push the updated `.github/workflows/deploy.yml` and frontend/backend changes (excluding `*.zip`).
4. Trigger **Deploy ResQLink to GitHub Pages** and verify real Fetch/XHR requests in Chrome DevTools.
