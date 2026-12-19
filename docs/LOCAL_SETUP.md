# ResQLink Local Setup

## Prerequisites

- Node.js 18+ (verified with Node v26.13.1, npm 11.20.0)
- Python 3.12 (matches AWS Lambda runtime in `backend/template.yaml`)

## Frontend Setup (Repository Root)

1. Install dependencies:
   ```powershell
   npm ci
   ```
2. Copy environment template:
   ```powershell
   Copy-Item .env.example .env
   ```
   - Keep `VITE_USE_MOCKS=true` for offline development with mock auth/data.
   - Set `VITE_USE_MOCKS=false` and fill `VITE_API_URL`, `VITE_AWS_REGION`, `VITE_COGNITO_USER_POOL_ID`, `VITE_COGNITO_CLIENT_ID` when connecting to a live deployed stack.
3. Start dev server:
   ```powershell
   npm run dev
   ```
4. Run tests:
   ```powershell
   npm test
   ```
5. Build production bundle:
   ```powershell
   npm run build
   ```

## Backend Setup (`backend/`)

1. Create and activate Python 3.12 virtual environment:
   ```powershell
   cd backend
   py -3.12 -m venv .venv
   .\.venv\Scripts\Activate.ps1
   ```
2. Install dependencies and pytest:
   ```powershell
   python -m pip install -r requirements.txt pytest
   ```
3. Copy environment template (optional for unit tests, required for DynamoDB Local):
   ```powershell
   Copy-Item .env.example .env
   ```
4. Run backend automated tests:
   ```powershell
   python -m pytest -q
   ```

## Security Notes

- Never commit `.env`, `.env.local`, AWS access keys, or Cognito tokens.
- `backend/.venv/` and `.aws-sam/` are ignored by `backend/.gitignore`.
- Do not deploy to AWS or create AWS resources without explicit approval.
