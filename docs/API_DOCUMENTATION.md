# ResQLink API Documentation

**API Base URL Placeholder:** `https://<API_ID>.execute-api.ap-southeast-2.amazonaws.com`  
*(Configured live API Gateway: `ResQLink-API`, ID `ub0qisy40j`, JWT Authorizer `ResQLink-CognitoAuth` / `16yk53`.)*

## Authentication Header

For JWT-protected routes, attach the Cognito JWT token:

```http
Authorization: Bearer <COGNITO_JWT_TOKEN>
Content-Type: application/json
```

All four Lambda handlers now support **both**:
- **API Gateway HTTP API v2** (`event.requestContext.http.method`, `event.rawPath`, `event.requestContext.authorizer.jwt.claims`)
- **API Gateway REST API v1** (`event.httpMethod`, `event.path`, `event.requestContext.authorizer.claims`)

CORS preflight (`OPTIONS`) returns `200 {"ok": true}` on every handler.

---

## Implemented Backend Endpoints (`backend/src/app.py`)

### 1. Emergency Lambda (`src.app.lambda_handler`)

- **`GET /emergencies`**
  - Auth: JWT (`ResQLink-CognitoAuth` on `ResQLink-API`)
  - Response `200`:
    ```json
    {
      "emergencies": [
        {
          "emergencyId": "uuid",
          "category": "medical",
          "priority": "high",
          "description": "string",
          "latitude": 13.0827,
          "longitude": 80.2707,
          "requiredSkills": ["first_aid"],
          "preferredLanguage": "English",
          "status": "pending",
          "createdAt": "ISO-8601"
        }
      ]
    }
    ```
- **`POST /emergencies`** (or `POST /emergency` on HTTP API v2)
  - Request:
    ```json
    {
      "category": "medical | food | shelter | rescue | transport",
      "priority": "low | medium | high | critical",
      "description": "string",
      "latitude": 13.0827,
      "longitude": 80.2707,
      "requiredSkills": ["medical"],
      "preferredLanguage": "en"
    }
    ```
  - Response `201`: `{ "emergency": {...}, "candidateCount": 1, "candidates": [...], "dispatchStatus": "awaiting_coordinator_approval | no_volunteers_found" }`
  - Errors: `400 {"error": "..."}`, `500 {"error": "Internal server error"}`

### 2. Volunteer Lambda (`src.app.volunteer_handler`)

- **`POST /volunteers`**
  - Auth: JWT required (`claims.sub`)
  - Request: `{ "name", "email", "phone", "skills": [], "languages": [], "latitude", "longitude" }`
  - Response `201`: `{ "message": "Volunteer registered successfully", "volunteer": { "volunteerId", "availability", "verified", "createdAt" } }`
  - Errors: `400` validation, `401` missing auth, `409` duplicate volunteer, `500` internal error.

### 3. Coordinator Lambda (`src.app.coordinator_handler`)

All routes require JWT + `coordinator` group membership (case-insensitive, supports array, comma-separated string, and HTTP API v2 `"[coordinator]"` format).

- **`GET /coordinator/volunteers/pending`** → `200 { "volunteers": [...] }`
- **`POST /coordinator/volunteers/{volunteerId}/approve`** → Body `{ "availability": "available" }` → `200 { "message", "volunteer" }`
- **`PATCH /coordinator/volunteers/{volunteerId}/availability`** → Body `{ "availability": "available | busy | offline" }` → `200 { "message", "volunteer" }`
- **`POST /coordinator/emergencies/{emergencyId}/assign`** → Body `{ "volunteerId": "uuid" }` → `201 { "message", "assignment" }`
- Errors: `400` validation, `403` non-coordinator, `404` missing record, `409` conflict/transaction canceled, `500` internal error.

### 4. Volunteer Assignment Lambda (`src.app.volunteer_assignment_handler`)

- **`POST /volunteer/assignments/{assignmentId}/accept`** → `200 { "message", "assignment" }`
- **`POST /volunteer/assignments/{assignmentId}/reject`** → `200 { "message", "assignment" }`
- Auth: JWT required (`claims.sub` verified atomically against volunteer `cognitoSub` in DynamoDB transaction).
- Errors: `400` missing ID, `401` unauthenticated, `404` not found, `405` invalid HTTP method, `409` already responded or ownership/state mismatch.

---

## Planned / Mock-Only Frontend Endpoints (Not Implemented in Backend)

- `GET /users/me`
- `GET /emergencies/my`, `GET /emergencies/{id}`, `GET /emergencies/{id}/timeline`
- `GET/PUT /volunteer/profile`, `GET /volunteer/assignments`, `PATCH /volunteer/assignments/{id}/status`, `GET /volunteer/assignments/history`
- `GET /coordinator/emergencies`, `PATCH /coordinator/emergencies/{id}/status|priority`, `POST /coordinator/emergencies/{id}/escalate|resources`, `GET /coordinator/volunteers`, `PATCH /coordinator/volunteers/{id}`, `GET /coordinator/alerts`, `POST /coordinator/alerts/{id}/acknowledge|escalate`, `GET /coordinator/resources`, `GET /coordinator/analytics/summary`
- Admin routes (`/admin/*`), Notifications (`/notifications/*`), S3 presigned uploads (`/uploads/presign`).
