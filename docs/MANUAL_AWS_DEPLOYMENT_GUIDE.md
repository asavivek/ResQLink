# ResQLink — Manual AWS Console Deployment Guide

**Region:** `ap-southeast-2` (Sydney) | **Runtime:** `Python 3.12` | **Architecture:** `x86_64`

> All AWS actions in this guide are **manual Console steps**. No AWS commands are run automatically.

## 1. Upload Packages (`backend/dist/`)

Each ZIP is 11,984 bytes, contains 10 files with POSIX forward slashes, includes `src/__init__.py` and `src/app.py`, and excludes `__pycache__`, `.venv`, tests, `.env`, and credentials.

| AWS Lambda Function | ZIP File | Handler | Recommended Timeout / Memory |
|---------------------|----------|---------|------------------------------|
| `ResQLink-EmergencyFunction` | `backend/dist/resqlink-emergency-function.zip` | `src.app.lambda_handler` | `30s` (or `60s`) / `256 MB` |
| `ResQLink-VolunteerFunction` | `backend/dist/resqlink-volunteer-function.zip` | `src.app.volunteer_handler` | `30s` / `256 MB` |
| `ResQLink-CoordinatorFunction` | `backend/dist/resqlink-coordinator-function.zip` | `src.app.coordinator_handler` | `30s` / `256 MB` |
| `ResQLink-VolunteerAssignmentFunction` | `backend/dist/resqlink-volunteer-assignment-function.zip` | `src.app.volunteer_assignment_handler` | `30s` / `256 MB` |

## 2. Environment Variables (Do NOT set `AWS_DEFAULT_REGION` manually)

AWS Lambda automatically sets `AWS_REGION` and `AWS_DEFAULT_REGION` to `ap-southeast-2`.

Set these custom variables on the functions:
- `EMERGENCIES_TABLE` = `ResQLink-Emergencies` (Emergency, Coordinator, VolunteerAssignment)
- `VOLUNTEERS_TABLE` = `ResQLink-Volunteers` (all 4)
- `ASSIGNMENTS_TABLE` = `ResQLink-Assignments` (Emergency, Coordinator, VolunteerAssignment)
- `DYNAMODB_ENDPOINT_URL` = `` (empty string)

## 3. Manual Console Steps

1. Open **AWS Lambda → Functions** in **`ap-southeast-2` (Sydney)**.
2. Open each function → **Code** tab → **Upload from → .zip file** → select its matching ZIP from `backend/dist/`.
3. Verify **Runtime settings → Handler** matches the table above.
4. For `ResQLink-EmergencyFunction`, open **Configuration → General configuration → Edit** and raise Timeout from `3s` to **`30s`** and Memory from `128 MB` to **`256 MB`**.
5. Open **API Gateway → `ResQLink-API` (`ub0qisy40j`)** and verify routes attach `ResQLink-CognitoAuth` (`16yk53`) and point to the matching Lambda functions.
6. Test `OPTIONS` and `GET /emergencies` from the API Gateway URL or Console **Test** tab.

## 4. DynamoDB Tables & GSIs Required

- `ResQLink-Emergencies` (`emergencyId` PK, GSI `StatusCreatedAtIndex`: `status` + `createdAt`)
- `ResQLink-Volunteers` (`volunteerId` PK, GSI `AvailabilityIndex`: `availability` + `volunteerId`)
- `ResQLink-Assignments` (`assignmentId` PK, GSIs `EmergencyAssignmentsIndex`, `VolunteerAssignmentsIndex`)
