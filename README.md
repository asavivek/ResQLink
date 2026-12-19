# ResQLink — Community Emergency Response & Coordination Platform

**WeMakeDevs AWS Winter Hacks 2026 | Team Edge Triggered**

ResQLink is a unified disaster response and emergency coordination web application connecting **citizens**, **vetted volunteers**, and **emergency coordinators** on a single React + AWS Serverless architecture.

> **Important Deployment Note:** Source code for the AWS SAM backend (`backend/`) is implemented and unit-tested (62/62 passing), but **no AWS resources are currently deployed**. When `VITE_USE_MOCKS=true` (or Cognito env vars are omitted), the frontend runs cleanly in offline mock mode for local development and hackathon demonstration.

---

## Problem Statement

During urban floods, cyclones, medical emergencies, and other disasters, affected citizens often struggle to reach overloaded helplines, while verified community volunteers and zone coordinators lack a shared real-time intake, matching, and dispatch workflow.

## Solution

ResQLink provides role-separated portals backed by a Python/AWS SAM serverless backend:

- **Citizen Portal** — Emergency reporting (GPS capture or manual address), category/urgency selection, live status tracking, and request history.
- **Volunteer Portal** — Incoming assignment offers (with privacy-locked address/contact until accepted), accept/decline workflow, active mission progression (`EN_ROUTE` → `IN_PROGRESS` → `RESOLVED`), availability management, skills/profile editing, and task history.
- **Coordinator Portal** — Dispatch console with KPIs, Recharts analytics, interactive emergency map, critical alerts panel, activity feed, resource allocation, escalations, and volunteer management.
- **Admin Portal** — Role-protected placeholder ready for future backend administration endpoints.
- **AWS Serverless Backend (`backend/`)** — Python 3.12 Lambda handlers, API Gateway REST API, Cognito User Pool authorizers, DynamoDB tables with GSIs, volunteer matching algorithm (Haversine distance + weighted scoring), and atomic `transact_write_items` assignment workflows.

---

## System Architecture

```text
React 18 + Vite + Tailwind (Citizen | Volunteer | Coordinator | Admin)
        │  Amplify v6 (Cognito JWT) + Axios API Adapters
        ▼
Amazon API Gateway (REST, stage: dev, CognitoAuthorizer)
        │
        ▼
AWS Lambda (Python 3.12)
  ├── EmergencyFunction           (POST /emergencies)
  ├── VolunteerFunction           (POST /volunteers)
  ├── CoordinatorFunction         (/coordinator/volunteers/*, /assign)
  └── VolunteerAssignmentFunction (/volunteer/assignments/{id}/accept|reject)
        │
        ▼
Amazon DynamoDB (PAY_PER_REQUEST)
  ├── ResQLink-Emergencies  (GSI: StatusCreatedAtIndex)
  ├── ResQLink-Volunteers   (GSI: AvailabilityIndex)
  └── ResQLink-Assignments  (GSIs: EmergencyAssignmentsIndex, VolunteerAssignmentsIndex)
```

---

## Technology Stack

- **Frontend:** React 18, Vite 7, Tailwind CSS 3, React Router 6, React Hook Form + Zod, Axios, AWS Amplify v6, MapLibre GL, Recharts 3, Lucide Icons, multilingual i18n (`en`, `ta`, `hi`).
- **Backend:** Python 3.12, Boto3, AWS SAM (`backend/template.yaml`).
- **AWS Services (defined in IaC, not yet deployed):** API Gateway, AWS Lambda, Amazon Cognito, Amazon DynamoDB.
- **Testing:** Pytest (backend), Vitest + React Testing Library + JSDOM (frontend).

---

## Directory Structure

```text
.
├── backend/
│   ├── src/
│   │   ├── app.py                   # Lambda handlers
│   │   └── services/                # Auth, emergency, matching, volunteer, coordinator, DynamoDB
│   ├── tests/                       # 62 pytest unit tests
│   ├── template.yaml                # AWS SAM template (API Gateway, Lambda, Cognito, DynamoDB)
│   ├── requirements.txt
│   └── .env.example
├── docs/
│   ├── INTEGRATION_AUDIT.md
│   ├── API_CONTRACT.md
│   ├── LOCAL_SETUP.md
│   └── INTEGRATION_STATUS.md
├── src/
│   ├── components/                  # Shared UI, layouts, maps, assistant
│   ├── context/                     # AuthContext, ThemeContext, HelplineContext
│   ├── pages/
│   │   ├── public/                  # Landing & informational pages
│   │   ├── citizen/                 # Citizen portal (Roshan)
│   │   ├── volunteer/               # Volunteer portal (Hector)
│   │   ├── coordinator/             # Coordinator portal, maps, charts (Raj)
│   │   └── admin/                   # Admin placeholder
│   ├── services/                    # API client, Cognito auth, contract adapters, mocks
│   └── tests/                       # 12 Vitest test files (56 tests)
├── .env.example
└── package.json
```

---

## Implemented Backend Endpoints vs. Mock-Only Features

### Implemented & Connected in `backend/template.yaml` (8 routes)

| Method | Route | Auth |
|--------|-------|------|
| `POST` | `/emergencies` | Public citizen intake |
| `POST` | `/volunteers` | `CognitoAuthorizer` |
| `GET` | `/coordinator/volunteers/pending` | `CognitoAuthorizer` + `coordinator` group |
| `POST` | `/coordinator/volunteers/{volunteerId}/approve` | `CognitoAuthorizer` + `coordinator` group |
| `PATCH` | `/coordinator/volunteers/{volunteerId}/availability` | `CognitoAuthorizer` + `coordinator` group |
| `POST` | `/coordinator/emergencies/{emergencyId}/assign` | `CognitoAuthorizer` + `coordinator` group |
| `POST` | `/volunteer/assignments/{assignmentId}/accept` | `CognitoAuthorizer` + `cognitoSub` check |
| `POST` | `/volunteer/assignments/{assignmentId}/reject` | `CognitoAuthorizer` + `cognitoSub` check |

### Currently Mock-Only (Gated Behind `VITE_USE_MOCKS=true`)

The following endpoints are referenced by frontend services for UI demonstration but are **not yet implemented** in `backend/`:
- Citizen reads: `GET /users/me`, `GET /emergencies/my`, `GET /emergencies/{id}`, `GET /emergencies/{id}/timeline`
- Volunteer reads/updates: `GET/PUT /volunteer/profile`, `GET /volunteer/assignments`, `PATCH /volunteer/assignments/{id}/status`, `GET /volunteer/assignments/history`
- Coordinator dashboard/analytics: `GET /coordinator/emergencies`, `PATCH /coordinator/emergencies/{id}/status|priority`, `POST /coordinator/emergencies/{id}/escalate|resources`, `GET /coordinator/volunteers`, `PATCH /coordinator/volunteers/{id}`, `GET /coordinator/alerts`, `POST /coordinator/alerts/{id}/acknowledge|escalate`, `GET /coordinator/resources`, `GET /coordinator/analytics/summary`
- Admin, notifications, and S3 presigned uploads.

See [docs/API_CONTRACT.md](./docs/API_CONTRACT.md) for full details.

---

## Local Setup & Installation

### Frontend

```powershell
npm ci
Copy-Item .env.example .env
npm run dev
```

### Backend (Python 3.12)

```powershell
cd backend
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt pytest
Copy-Item .env.example .env
```

See [docs/LOCAL_SETUP.md](./docs/LOCAL_SETUP.md) for full setup instructions.

---

## Environment Variables

### Frontend (`.env.example`)
- `VITE_API_URL` — Deployed API Gateway base URL (leave empty in mock mode).
- `VITE_AWS_REGION` — AWS region (e.g. `ap-south-1`).
- `VITE_COGNITO_USER_POOL_ID` — Cognito User Pool ID.
- `VITE_COGNITO_CLIENT_ID` — Cognito App Client ID (public client, no secret).
- `VITE_USE_MOCKS` — `true` for offline mock mode, `false` for live API + Cognito.
- `VITE_MAP_NAME`, `VITE_MAP_API_KEY` — Optional Amazon Location Service map configuration.

> **Security:** Never place Groq or other private API keys in `VITE_*` variables. Client-side Groq calls have been removed from `src/services/assistantService.js`.

### Backend (`backend/.env.example`)
- `AWS_DEFAULT_REGION` (default `ap-south-1`)
- `EMERGENCIES_TABLE`, `VOLUNTEERS_TABLE`, `ASSIGNMENTS_TABLE`
- `DYNAMODB_ENDPOINT_URL` (empty for AWS, `http://localhost:8000` for DynamoDB Local)

---

## Testing & Verification

### Backend Tests
```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -q
```
Verified baseline: **`62 passed`**

### Frontend Tests
```powershell
npx vitest run --maxWorkers=2 --testTimeout=15000
```
Verified baseline: **`12 test files passed, 56 tests passed`**

### Production Build
```powershell
npm run build
```
Verified baseline: **Clean Vite production build (`dist/`)**

---

## Team Contributions (Team Edge Triggered)

- **Vivek Patel (`asavivek`)** — Python AWS Lambda backend, DynamoDB schema & atomic transactions, AWS SAM template, API contract adapters, security remediations, and full-stack unification.
- **Roshan (`ROSHAN987274`)** — Main React frontend, Public/Auth/Citizen portals, design system, multilingual i18n, and AI assistant UI.
- **Raj (`rajmanan133-creator`)** — Coordinator Portal, dispatch console, Recharts analytics, interactive emergency map, alerts, and escalations.
- **Hector (`joewalker0360`)** — Volunteer Portal (dashboard, privacy-locked offer acceptance, mission status progression, availability, profile, and history).

---

## Known Limitations

- AWS SAM stack (`backend/template.yaml`) is not yet deployed to AWS.
- Read/update/admin/notification/upload endpoints listed above remain unimplemented in `backend/`.
- `ResQLinkUserPool` in `backend/template.yaml` does not yet declare custom schema attributes (`custom:role`, `custom:preferred_language`, `custom:status`, `custom:locality`).
- `backend/src/app.py` currently uses permissive CORS (`*`) and `DEBUG` print logging — tighten before production deployment.
- Remote LLM/voice transcription (`assistantService.js`) is disabled client-side until a server-side proxy is added.
