# ResQLink Integration Audit

Generated from the actual codebase in `C:\Users\asavi\AWS-Winter-hacks-shared`.

## 1. Repository & Git State

- **Remote:** `origin` -> `https://github.com/ROSHAN987274/AWS-Winter-hacks.git`
- **Branch:** `main`
- **Local commit ahead of `origin/main`:** `5265a40 Add ResQLink AWS serverless backend` (21 files, strictly under `backend/`).
- **Working tree:** Clean prior to this audit.
- **Root `.gitignore`:** Covers `node_modules`, `dist`, `.env`, `.env.local`, `.env.*.local`, `*.log`, `.DS_Store`.
- **Backend `backend/.gitignore`:** Covers `.venv/`, `__pycache__/`, `*.py[cod]`, `.pytest_cache/`, `.aws-sam/`, `.env`, `.env.*`, `!.env.example`, `*.log`.

## 2. Existing Frontend Architecture

- **Root:** `src/` (Vite + React 18.3.1 + Tailwind CSS + React Router v6 + Zod + react-hook-form + axios + aws-amplify v6 + maplibre-gl).
- **Entry point:** `src/main.jsx` -> `src/App.jsx`.
- **Routing:** `AppRoutes` inside `BrowserRouter` with `basename={import.meta.env.BASE_URL}`.
- **Auth layer:**
  - `src/context/AuthContext.jsx`: manages `user`, `loading`, `language`, session cleanup, and registers token provider (`authService.getIdToken`) and 401 handler with `src/services/api.js`.
  - `src/services/authService.js`: uses AWS Amplify v6 Cognito auth when `VITE_AWS_REGION`, `VITE_COGNITO_USER_POOL_ID`, and `VITE_COGNITO_CLIENT_ID` are set and `VITE_USE_MOCKS !== 'true'`.
  - Mock mode fallback: `src/services/mocks/mockAuth.js`.
- **HTTP client:** `src/services/api.js` (Axios instance with `baseURL: import.meta.env.VITE_API_URL || ''`, 15s timeout, `Authorization: Bearer <idToken>`).
- **Implemented Portals:**
  - Public pages (`src/pages/public/*`): Home, Disasters, DisasterType, HowItWorks, Citizens, Volunteers, Organisations, About, Credits.
  - Auth pages: Login, StaffLogin, Register, ForgotPassword.
  - Citizen portal (`src/pages/citizen/*`): Dashboard, ReportEmergency, TrackEmergency, History, Support.
  - Volunteer portal: `src/pages/volunteer/MinimalPlaceholder.jsx` (integration stub).
  - Coordinator portal: `src/pages/coordinator/MinimalPlaceholder.jsx` (integration stub).
  - Admin portal: `src/pages/admin/MinimalPlaceholder.jsx` (integration stub).

## 3. Existing Backend Architecture (`backend/`)

- **Runtime:** Python 3.12, AWS Lambda, API Gateway REST API (`ResQLinkApi`, stage `dev`), AWS Cognito User Pool (`ResQLink-Users`, client `ResQLink-Web-Client` with `GenerateSecret: false`), DynamoDB (PAY_PER_REQUEST).
- **IaC:** `backend/template.yaml` (AWS SAM).
- **Handlers (`backend/src/app.py`):**
  - `lambda_handler` -> `EmergencyFunction`
  - `volunteer_handler` -> `VolunteerFunction`
  - `coordinator_handler` -> `CoordinatorFunction`
  - `volunteer_assignment_handler` -> `VolunteerAssignmentFunction`
- **Services (`backend/src/services/`):**
  - `auth_service.py`: checks `"coordinator"` in `cognito:groups`.
  - `emergency_service.py`: validates and constructs emergency records.
  - `matching_service.py`: Haversine distance + weighted volunteer scoring.
  - `dispatch_service.py`: helper wrapping `create_emergency` + `match_volunteers`.
  - `volunteer_service.py`: registration, approval, availability updates.
  - `coordinator_service.py`: pending list, approval, availability, assignment, respond.
  - `dynamodb_service.py`: Boto3 DynamoDB CRUD + `transact_write_items` atomic assignment creation and accept/reject transactions.
- **Empty scaffold folders:** `backend/src/functions/{dispatch,emergencies,matching,notifications,resources,volunteers}`.
- **Dependencies:** `backend/requirements.txt` (`boto3>=1.34,<2`).

## 4. Implemented Backend Endpoints (Verified in `template.yaml` and `app.py`)

| Method | Path | Handler | Authorizer | Group / Identity Check |
|--------|------|---------|------------|------------------------|
| POST | `/emergencies` | `EmergencyFunction` | None (public) | None |
| POST | `/volunteers` | `VolunteerFunction` | `CognitoAuthorizer` | Requires `claims.sub` |
| GET | `/coordinator/volunteers/pending` | `CoordinatorFunction` | `CognitoAuthorizer` | Requires `coordinator` group |
| POST | `/coordinator/volunteers/{volunteerId}/approve` | `CoordinatorFunction` | `CognitoAuthorizer` | Requires `coordinator` group |
| PATCH | `/coordinator/volunteers/{volunteerId}/availability` | `CoordinatorFunction` | `CognitoAuthorizer` | Requires `coordinator` group |
| POST | `/coordinator/emergencies/{emergencyId}/assign` | `CoordinatorFunction` | `CognitoAuthorizer` | Requires `coordinator` group |
| POST | `/volunteer/assignments/{assignmentId}/accept` | `VolunteerAssignmentFunction` | `CognitoAuthorizer` | Requires `claims.sub` matching volunteer `cognitoSub` |
| POST | `/volunteer/assignments/{assignmentId}/reject` | `VolunteerAssignmentFunction` | `CognitoAuthorizer` | Requires `claims.sub` matching volunteer `cognitoSub` |

## 5. Missing Backend Endpoints (Referenced by Frontend)

| Frontend Service | Method & Path | Status |
|------------------|---------------|--------|
| `authService.js` | `GET /users/me` | Missing (frontend falls back to Cognito claims) |
| `emergencyService.js` | `GET /emergencies/my` | Missing |
| `emergencyService.js` | `GET /emergencies/{id}` | Missing |
| `emergencyService.js` | `GET /emergencies/{id}/timeline` | Missing |
| `assignmentService.js` | `GET /volunteer/assignments` | Missing |
| `assignmentService.js` | `PATCH /volunteer/assignments/{id}/status` | Missing |
| `assignmentService.js` | `GET /volunteer/assignments/history` | Missing |
| `dispatchService.js` | `GET /coordinator/emergencies` | Missing |
| `dispatchService.js` | `PATCH /coordinator/emergencies/{id}/status` | Missing |
| `dispatchService.js` | `PATCH /coordinator/emergencies/{id}/priority` | Missing |
| `dispatchService.js` | `POST /coordinator/emergencies/{id}/escalate` | Missing |
| `dispatchService.js` | `POST /coordinator/emergencies/{id}/resources` | Missing |
| `adminService.js` | `GET /admin/users` | Missing |
| `adminService.js` | `POST /admin/users/{id}/approve` | Missing (coordinator route exists instead) |
| `adminService.js` | `PATCH /admin/users/{id}/role` | Missing |
| `adminService.js` | `GET /admin/audit` | Missing |
| `adminService.js` | `PUT /admin/platform/config` | Missing |
| `notificationService.js` | `GET /notifications` | Missing |
| `notificationService.js` | `PATCH /notifications/{id}/read` | Missing |
| `notificationService.js` | `POST /notifications/read-all` | Missing |
| `uploadService.js` | `POST /uploads/presign` | Missing |

## 6. Request/Response & Contract Mismatches

1. **`POST /emergencies` request payload**
   - Frontend sends: `{ category: 'FLOOD_RESCUE'|'MEDICAL'|'FIRE'|'FOOD'|'SHELTER'|'TRANSPORTATION'|'MISSING_PERSON'|'OTHER', priority: 'CRITICAL'|'HIGH'|'MEDIUM'|'NORMAL', affectedCount, preferredLanguage: 'en'|'ta'|'hi', description, requiredAssistance: string[], locality, address, coordinates: { lat, lng } | null, contactPhone, attachmentKey }`.
   - Backend requires: `{ category: 'medical'|'food'|'shelter'|'rescue'|'transport', priority: 'low'|'medium'|'high'|'critical', description, latitude: number, longitude: number, requiredSkills?: string[], preferredLanguage?: string }`.
   - Impact: Direct call from frontend fails validation (400) for category, priority (`NORMAL`), and location (`coordinates` object vs flat `latitude`/`longitude`).
2. **`POST /emergencies` response payload**
   - Backend returns `{ emergency: { emergencyId, ... status: 'pending' }, candidateCount, candidates, dispatchStatus }`.
   - Frontend expects top-level emergency object with `id`, uppercase `status`/`category`/`priority`, and `coordinates: { lat, lng }`.
3. **Volunteer assignment response route**
   - Frontend calls `POST /volunteer/assignments/{assignmentId}/respond` with `{ decision }`.
   - Backend implements `POST /volunteer/assignments/{assignmentId}/accept` and `POST /volunteer/assignments/{assignmentId}/reject`.
4. **Error payload shape**
   - Backend returns `{ "error": "..." }`.
   - Frontend `normalizeApiError()` reads `data?.message` (falls back to generic message when only `error` is present).
5. **Volunteer registration & coordinator approval services**
   - `src/services/volunteerService.js` is currently a stub returning `null`.
   - No frontend methods exist yet for `POST /volunteers`, `GET /coordinator/volunteers/pending`, `POST /coordinator/volunteers/{id}/approve`, or `PATCH /coordinator/volunteers/{id}/availability`.

## 7. Authentication & Authorization Mismatches

1. **Cognito group casing:**
   - Backend `template.yaml` creates group `coordinator` (lowercase).
   - Backend `auth_service.py` checks `"coordinator" in groups` (case-sensitive).
   - Frontend `extractRoleFromClaims()` checks `Object.values(ROLES)` which are uppercase (`CITIZEN`, `VOLUNTEER`, `COORDINATOR`, `ADMIN`). A user in Cognito group `coordinator` is currently classified as `CITIZEN` on the frontend.
2. **Cognito custom attributes:**
   - Frontend `signUp` sends `custom:role` and `custom:preferred_language` and `phone_number`.
   - `ResQLinkUserPool` in `template.yaml` does not declare custom schema attributes (`custom:role`, `custom:preferred_language`, `custom:status`, `custom:locality`).
3. **`POST /emergencies` auth posture:**
   - Currently unauthenticated in `template.yaml` (public citizen intake).
   - Frontend requires a `CITIZEN` account (`assertPermission(user, 'emergency:create')`) before calling `POST /emergencies`, and attaches `Authorization: Bearer <idToken>`.
4. **Token format:**
   - Frontend sends `Authorization: Bearer <idToken>`. API Gateway REST CognitoAuthorizer accepts this and populates `requestContext.authorizer.claims`.

## 8. Database Integration Requirements

DynamoDB tables defined in `backend/template.yaml`:
- `ResQLink-Emergencies`: PK `emergencyId` (S), GSI `StatusCreatedAtIndex` (`status` HASH, `createdAt` RANGE, Projection ALL).
- `ResQLink-Volunteers`: PK `volunteerId` (S), GSI `AvailabilityIndex` (`availability` HASH, `volunteerId` RANGE, Projection ALL).
- `ResQLink-Assignments`: PK `assignmentId` (S), GSIs `EmergencyAssignmentsIndex` (`emergencyId` + `createdAt`), `VolunteerAssignmentsIndex` (`volunteerId` + `createdAt`).

**Integration note:**
- Atomic transactions in `dynamodb_service.py` (`create_assignment_transaction` and `respond_to_assignment_transaction`) are well-structured with conditional checks and should be preserved as-is.
- `get_dynamodb_client()` uses `@lru_cache(maxsize=1)` with no key arguments; avoid mutating env vars after first call inside a single process.

## 9. Required Environment Variables

### Frontend (`.env.example` at repo root)
- `VITE_API_URL`: API Gateway base URL (e.g. `https://<api-id>.execute-api.<region>.amazonaws.com/dev`)
- `VITE_AWS_REGION`: AWS region (e.g. `ap-south-1`)
- `VITE_COGNITO_USER_POOL_ID`: Cognito User Pool ID
- `VITE_COGNITO_CLIENT_ID`: Cognito App Client ID (public web client, no secret)
- `VITE_USE_MOCKS`: `true` for offline mock mode, `false` for live API + Cognito
- `VITE_MAP_NAME`, `VITE_MAP_API_KEY`: Optional Amazon Location Service map
- `VITE_GROQ_API_KEY`, `VITE_GROQ_MODEL`: Optional AI assistant

### Backend (`backend/.env.example`)
- `AWS_DEFAULT_REGION` (default `ap-south-1`)
- `EMERGENCIES_TABLE` (`ResQLink-Emergencies`)
- `VOLUNTEERS_TABLE` (`ResQLink-Volunteers`)
- `ASSIGNMENTS_TABLE` (`ResQLink-Assignments`)
- `DYNAMODB_ENDPOINT_URL` (empty for AWS, or `http://localhost:8000` for DynamoDB Local)

## 10. Integration Risks

- Attempting to send unmapped frontend enum values (`FLOOD_RESCUE`, `NORMAL`) to the backend will return HTTP 400.
- Lowercase `coordinator` Cognito group causes frontend RBAC to downgrade coordinators to `CITIZEN`.
- Debug `print()` statements in `backend/src/app.py` and `dynamodb_service.py` should be cleaned up before production.
- Missing `GET` endpoints mean Citizen History/Tracking and Volunteer/Coordinator/Admin lists cannot load live data from the current backend alone.

## 11. Additional Contributor: Hector (`resqlink-volunteer-module`)

- **Repository:** `https://github.com/joewalker0360/resqlink-volunteer-module`
- **Architecture:** Drop-in React module designed specifically for Roshan's ResQLink frontend — **no separate backend and no separate authentication system.** Reuses `AuthContext` (AWS Cognito), `VolunteerLayout`, `ProtectedRoute`, and shared design tokens.
- **Integrated Pages (`src/pages/volunteer/`):**
  - `VolunteerDashboard.jsx` — incoming offers (privacy-locked address/contact until `ACCEPTED`), Accept/Decline actions, active mission progression (`EN_ROUTE` -> `IN_PROGRESS` -> `RESOLVED`), field hazard alert modal.
  - `VolunteerAvailability.jsx` — duty status toggle, travel radius, Chennai quick-pick staging areas, GPS capture, location-sharing consent.
  - `VolunteerProfile.jsx` — skills chips, spoken languages (`en`, `ta`, `hi`), experience level, locality, reliability metrics.
  - `VolunteerHistory.jsx` — completed/resolved assignments table.
- **Contract Alignment Applied During Merge:**
  - `assignmentService.respond()` routes live calls to the real Python Lambda endpoints `POST /volunteer/assignments/{assignmentId}/accept` and `POST /volunteer/assignments/{assignmentId}/reject` (replacing `/respond`), while preserving Hector's stateful mock transitions (`ACCEPT`/`DECLINE`).
  - `volunteerService.js` merges Hector's profile/availability APIs (`getProfile`, `saveProfile`, `toggleAvailability`, `VOLUNTEER_SKILL_OPTIONS`) with `register(payload)` wired to `POST /volunteers`.
- **Remaining Unimplemented Backend Endpoints for Hector's Portal:**
  - `GET /volunteer/profile`, `PUT /volunteer/profile` (currently `getProfile` propagates API errors in live mode).
  - `GET /volunteer/assignments`, `PATCH /volunteer/assignments/{id}/status`, `GET /volunteer/assignments/history`.

## 12. Additional Contributor: Raj (`rajmanan133-creator/ResQLink`, commit `dad3df3`)

- **Integrated Branch:** `integration/raj-coordinator-portal`
- **New Dependency:** `recharts@^3.11.3`
- **Integrated Pages & Components (`src/pages/coordinator/`):**
  - `CoordinatorDashboard.jsx`, `CoordinatorEscalations.jsx`, `CoordinatorMap.jsx`, `CoordinatorResources.jsx`, `CoordinatorVolunteers.jsx`
  - Charts: `NeedsByCategoryChart.jsx`, `ResponseTrendChart.jsx`, `VolunteerStatusChart.jsx`
  - Map: `CoordinatorEmergencyMap.jsx`, `MapDetailDrawer.jsx`, `MapLegend.jsx`, `mapProjection.js`
  - Widgets: `CriticalAlertsPanel.jsx`, `RecentActivityFeed.jsx`
  - Mock store & tests: `src/services/mocks/mockCoordinatorData.js`, `src/tests/coordinator.test.jsx`
- **Overlapping Files Merged Cleanly:**
  - `src/App.jsx`, `src/services/dispatchService.js`, `src/services/mocks/mockEmergencies.js`, `src/tests/integration.test.jsx`, `package.json` / `package-lock.json`
- **Unimplemented Backend Endpoints Required by Raj's Portal (Mock-only today):**
  - `GET /coordinator/emergencies`, `PATCH /coordinator/emergencies/{id}/status`, `PATCH /coordinator/emergencies/{id}/priority`, `POST /coordinator/emergencies/{id}/escalate`, `POST /coordinator/emergencies/{id}/resources`
  - `GET /coordinator/volunteers`, `PATCH /coordinator/volunteers/{id}`
  - `GET /coordinator/alerts`, `POST /coordinator/alerts/{id}/acknowledge`, `POST /coordinator/alerts/{id}/escalate`
  - `GET /coordinator/resources`, `GET /coordinator/analytics/summary`


