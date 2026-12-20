# Live AWS Frontend Configuration Guide

## 1. Required GitHub Actions Repository Variables

Go to **GitHub → `asavivek/ResQLink` → Settings → Secrets and variables → Actions → Variables** and add these **5 public build-time variables**:

| Variable Name | Value |
|---------------|-------|
| `VITE_USE_MOCKS` | `false` *(for live AWS mode)* or `true` *(for demo mock mode)* |
| `VITE_API_URL` | Your API Gateway Invoke URL (e.g. `https://ub0qisy40j.execute-api.ap-southeast-2.amazonaws.com`) |
| `VITE_AWS_REGION` | `ap-southeast-2` |
| `VITE_COGNITO_USER_POOL_ID` | Your Cognito User Pool ID (from AWS Cognito Console) |
| `VITE_COGNITO_CLIENT_ID` | Your Cognito App Client ID (public web client, **no secret**) |

> **Never** put AWS access keys, secret keys, or Cognito client secrets into `VITE_*` variables. They are bundled into public browser JavaScript.

## 2. How the Updated Workflow Works (`.github/workflows/deploy.yml`)

- Validates `VITE_USE_MOCKS` is explicitly set (fails the build instead of silently falling back to mock mode).
- When `VITE_USE_MOCKS=false`, validates all 4 required AWS variables are non-empty before running `npm run build`.
- Preserves GitHub Pages base path `base: '/ResQLink/'` and SPA `404.html` fallback.

## 3. Deploying Through GitHub Actions

1. Add the 5 repository variables above.
2. Push your commit to `integration/raj-coordinator-portal` (or trigger manually under **Actions → Deploy ResQLink to GitHub Pages → Run workflow**).

## 4. Verifying Live API Requests in Chrome DevTools

1. Open `https://asavivek.github.io/ResQLink/` and open **DevTools → Network → Fetch/XHR**.
2. Confirm **"Sample data (mock mode)"** does **not** appear.
3. Submit an emergency report and verify a real `POST` request appears targeting `VITE_API_URL` with `Authorization: Bearer <token>` (or `201` / error JSON from API Gateway — never a local random `RSQ####` ID without a network request).

## 5. Identifying Accidental Mock Mode

- Banner or subtitle displays `Sample data (mock mode)`.
- Emergency IDs match random `RSQ####` generated client-side with **0** Fetch/XHR requests in DevTools.
- Check that `VITE_USE_MOCKS` is set to `false` (string) in GitHub Actions Variables and rebuild.

## 6. Troubleshooting CORS & Auth Errors

- **CORS blocked:** Verify API Gateway `ResQLink-API` allows origin `https://asavivek.github.io` (or `*` during testing), methods `GET,POST,PATCH,OPTIONS`, and headers `Content-Type,Authorization`.
- **`401 Unauthorized`:** Confirm `VITE_COGNITO_USER_POOL_ID` and `VITE_COGNITO_CLIENT_ID` match the issuer/audience configured on `ResQLink-CognitoAuth`.
- **`403 Coordinator access required`:** Confirm the signed-in user belongs to the `coordinator` group in Cognito.
- **`404 Not Found`:** Align API Gateway route paths (`POST /emergency` vs `POST /emergencies`, `POST /assign-volunteer` vs `POST /coordinator/emergencies/{emergencyId}/assign`).
