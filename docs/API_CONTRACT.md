# ResQLink API Contract (Verified Implemented Backend)

This document reflects the **actual implemented routes** in `backend/template.yaml` and `backend/src/app.py`, alongside the frontend service layer integration in `src/services/`.

For the broader aspirational spec, see [BACKEND_HANDOFF.md](../BACKEND_HANDOFF.md).

## Authentication

- **Provider:** AWS Cognito User Pool (`ResQLink-Users`)
- **App Client:** `ResQLink-Web-Client` (`GenerateSecret: false`)
- **Header:** `Authorization: Bearer <Cognito ID Token>`
- **Coordinator Role:** Cognito group `coordinator` (backend checks `"coordinator" in groups`; frontend `extractRoleFromClaims()` matches case-insensitively to `ROLES.COORDINATOR`).

## Error Format

All implemented backend routes return JSON error bodies:

```json
{
  "error": "Human-readable error message"
}
```

Frontend `normalizeApiError()` in `src/services/api.js` reads `data?.message || data?.error`.

## Implemented Endpoints

### 1. Create Emergency
- **Route:** `POST /emergencies`
- **Auth:** Public (no API Gateway authorizer)
- **Handler:** `src.app.lambda_handler`
- **Request Body:**
```json
{
  "category": "medical | food | shelter | rescue | transport",
  "priority": "low | medium | high | critical",
  "description": "string (required)",
  "latitude": 13.0827,
  "longitude": 80.2707,
  "requiredSkills": ["medical"],
  "preferredLanguage": "en"
}
```
- **Response (`201 Created`):**
```json
{
  "emergency": {
    "emergencyId": "uuid",
    "category": "medical",
    "priority": "critical",
    "description": "string",
    "latitude": 13.0827,
    "longitude": 80.2707,
    "requiredSkills": ["medical"],
    "preferredLanguage": "en",
    "status": "pending",
    "createdAt": "ISO-8601"
  },
  "candidateCount": 1,
  "candidates": [
    {
      "volunteerId": "uuid",
      "name": "string",
      "distanceKm": 0.42,
      "matchingScore": 92.5,
      "matchedSkills": ["medical"],
      "missingSkills": []
    }
  ],
  "dispatchStatus": "awaiting_coordinator_approval | no_volunteers_found"
}
```
- **Frontend Adapter:** `src/services/emergencyService.js` (`toBackendEmergencyPayload` and `mapBackendEmergency`).

### 2. Register Volunteer
- **Route:** `POST /volunteers`
- **Auth:** `CognitoAuthorizer` (requires `claims.sub`)
- **Handler:** `src.app.volunteer_handler`
- **Request Body:**
```json
{
  "name": "string",
  "email": "string",
  "phone": "string",
  "skills": ["medical"],
  "languages": ["English"],
  "latitude": 13.0827,
  "longitude": 80.2707
}
```
- **Response (`201 Created`):**
```json
{
  "message": "Volunteer registered successfully",
  "volunteer": {
    "volunteerId": "uuid",
    "availability": "offline",
    "verified": false,
    "createdAt": "ISO-8601"
  }
}
```
- **Frontend Service:** `volunteerService.register(payload)` in `src/services/volunteerService.js`.

### 3. List Pending Volunteers
- **Route:** `GET /coordinator/volunteers/pending`
- **Auth:** `CognitoAuthorizer` + `coordinator` group
- **Response (`200 OK`):** `{ "volunteers": [ /* sanitized volunteer objects */ ] }`
- **Frontend Service:** `dispatchService.listPendingVolunteers(user)`

### 4. Approve Volunteer
- **Route:** `POST /coordinator/volunteers/{volunteerId}/approve`
- **Auth:** `CognitoAuthorizer` + `coordinator` group
- **Request Body:** `{ "availability": "available | busy | offline" }` (defaults to `"available"`)
- **Response (`200 OK`):** `{ "message": "Volunteer approved successfully", "volunteer": { ... } }`
- **Frontend Service:** `dispatchService.approveVolunteer(user, volunteerId, availability)`

### 5. Update Volunteer Availability
- **Route:** `PATCH /coordinator/volunteers/{volunteerId}/availability`
- **Auth:** `CognitoAuthorizer` + `coordinator` group
- **Request Body:** `{ "availability": "available | busy | offline" }`
- **Response (`200 OK`):** `{ "message": "Volunteer availability updated", "volunteer": { ... } }`
- **Frontend Service:** `dispatchService.updateVolunteerAvailability(user, volunteerId, availability)`

### 6. Assign Emergency to Volunteer
- **Route:** `POST /coordinator/emergencies/{emergencyId}/assign`
- **Auth:** `CognitoAuthorizer` + `coordinator` group
- **Request Body:** `{ "volunteerId": "uuid" }`
- **Response (`201 Created`):**
```json
{
  "message": "Volunteer assigned successfully",
  "assignment": {
    "assignmentId": "uuid",
    "emergencyId": "uuid",
    "volunteerId": "uuid",
    "status": "assigned",
    "createdAt": "ISO-8601"
  }
}
```
- **Errors:** `400` validation, `403` non-coordinator, `404` missing emergency/volunteer, `409` transaction conflict.
- **Frontend Service:** `dispatchService.manageAssignment(user, emergencyId, volunteerId)`

### 7. Accept Assignment
- **Route:** `POST /volunteer/assignments/{assignmentId}/accept`
- **Auth:** `CognitoAuthorizer` + volunteer `cognitoSub` conditional check
- **Response (`200 OK`):** `{ "message": "Assignment accepted successfully", "assignment": { ... } }`
- **Errors:** `401` unauthenticated, `404` not found, `409` already responded / identity or state mismatch.
- **Frontend Service:** `assignmentService.respond(user, assignmentId, 'accept')`

### 8. Reject Assignment
- **Route:** `POST /volunteer/assignments/{assignmentId}/reject`
- **Auth:** `CognitoAuthorizer` + volunteer `cognitoSub` conditional check
- **Response (`200 OK`):** `{ "message": "Assignment rejected successfully", "assignment": { ... } }`
- **Errors:** `401` unauthenticated, `404` not found, `409` already responded / identity or state mismatch.
- **Frontend Service:** `assignmentService.respond(user, assignmentId, 'reject')`

## Not Yet Implemented in Backend

The following routes are referenced by frontend services (including Hector's Volunteer Portal) or placeholders but do **not** exist in `backend/template.yaml` or `backend/src/app.py`:

- `GET /users/me`
- `GET /emergencies/my`, `GET /emergencies/{id}`, `GET /emergencies/{id}/timeline`
- `GET /volunteer/profile`, `PUT /volunteer/profile`
- `GET /volunteer/assignments`, `PATCH /volunteer/assignments/{id}/status`, `GET /volunteer/assignments/history`
- `GET /coordinator/emergencies`, `PATCH /coordinator/emergencies/{id}/status`, `PATCH /coordinator/emergencies/{id}/priority`, `POST /coordinator/emergencies/{id}/escalate`, `POST /coordinator/emergencies/{id}/resources`
- `GET /coordinator/volunteers`, `PATCH /coordinator/volunteers/{id}`
- `GET /coordinator/alerts`, `POST /coordinator/alerts/{id}/acknowledge`, `POST /coordinator/alerts/{id}/escalate`
- `GET /coordinator/resources`, `GET /coordinator/analytics/summary`
- `GET /admin/users`, `POST /admin/users/{id}/approve`, `PATCH /admin/users/{id}/role`, `GET /admin/audit`, `PUT /admin/platform/config`
- `GET /notifications`, `PATCH /notifications/{id}/read`, `POST /notifications/read-all`
- `POST /uploads/presign`
