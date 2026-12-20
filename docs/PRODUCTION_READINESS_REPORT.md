# ResQLink — Production Readiness Report

**Repository:** `https://github.com/asavivek/ResQLink`  
**Live Frontend (GitHub Pages):** `https://asavivek.github.io/ResQLink/`  
**Backend Target Region:** `ap-southeast-2` (Sydney)

## Summary

| Area | Status | Notes |
|------|--------|-------|
| All 4 Lambda handlers (v1 + v2) | Ready locally | Support REST API v1 & HTTP API v2, `jwt.claims`, `OPTIONS`, `GET /emergencies` Decimal serialization |
| Auth & RBAC logic | Hardened & tested | Case-insensitive `coordinator` group (supports `"[coordinator]"`), volunteer ownership enforced via DynamoDB conditional checks |
| DynamoDB auth bug | Fixed & tested | Direct `boto3.resource`/`boto3.client` (no manual `Session` dropping `AWS_SESSION_TOKEN`) |
| Lambda ZIP packages (4) | Verified POSIX | `backend/dist/*.zip`, 11,984 bytes each, 10 files, `src/__init__.py` + `src/app.py`, zero backslashes |
| Backend unit tests | **79 passed** | 62 original + 17 new HTTP API v2 & security tests |
| Frontend tests & build | Verified | 56 tests + clean Vite build (`base: '/ResQLink/'`) |
| Secret exposure | Clean | Zero hardcoded AWS/Groq secrets; `VITE_GROQ_API_KEY` removed from client |

## Recommended Production Lambda Settings (Manual Console Action)

- **Timeout:** Increase `ResQLink-EmergencyFunction` from `3s` to **`30s`** (or `60s` to match `template.yaml`) to prevent cold-start timeouts.
- **Memory:** Increase from `128 MB` to **`256 MB`** (faster Python startup and lower cold-start latency).

## Remaining Items Before Full Production

1. **Upload the 4 verified ZIP packages** in `backend/dist/` via AWS Console (manual steps in `docs/MANUAL_AWS_DEPLOYMENT_GUIDE.md`).
2. **Restrict CORS origin** in `backend/src/app.py` and API Gateway from `'*'` to `https://asavivek.github.io` once testing is complete.
3. **Implement remaining read/update endpoints** documented in `docs/API_DOCUMENTATION.md` if migrating Citizen/Volunteer/Coordinator reads off mock mode.
4. **Add Cognito custom attributes** (`custom:role`, `custom:preferred_language`, `custom:status`, `custom:locality`) if using Amplify `signUp()` against the live pool.
5. **Remove `DEBUG` print statements** in `backend/src/app.py` and `dynamodb_service.py` or switch to structured Python `logging`.
