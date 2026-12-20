# ResQLink — Manual AWS Console Deployment Guide (`ap-southeast-2` / Sydney)

This guide matches `backend/template.yaml` and `backend/src/app.py` exactly.
No application logic has been modified.

## Deployment Package

- **ZIP file:** `backend/dist/resqlink-backend-lambda.zip`
- **Root structure inside ZIP:** `src/app.py`, `src/services/*.py` (uses POSIX forward slashes for AWS Lambda Linux).
- **Dependencies:** Only Python 3.12 stdlib + `boto3`/`botocore` (preinstalled in the AWS Lambda `python3.12` managed runtime). No `.venv`, `tests/`, `.env`, `__pycache__`, or credentials are included.
- **Runtime:** `Python 3.12`
- **Architecture:** `x86_64`
- **Timeout:** `60` seconds
- **Memory:** `256` MB
- **AWS Region:** `ap-southeast-2` (Sydney)

> **Important Note on `AWS_DEFAULT_REGION`:** AWS Lambda reserves `AWS_DEFAULT_REGION` and automatically injects the function's deployment region (`ap-southeast-2`) at runtime — you cannot manually set `AWS_DEFAULT_REGION` in the Lambda Console's Environment Variables UI. Deploying the functions in **`ap-southeast-2` (Sydney)** automatically makes `os.environ.get("AWS_DEFAULT_REGION")` return `ap-southeast-2` (overriding the `ap-south-1` fallback in `dynamodb_service.py`).

---

## Step 1 — DynamoDB Tables (Region: `ap-southeast-2`)

Create these **3 tables** (`PAY_PER_REQUEST` / On-demand capacity):

1. **`ResQLink-Emergencies`**
   - Partition key: `emergencyId` (String)
   - GSI: `StatusCreatedAtIndex` — Partition key `status` (String), Sort key `createdAt` (String), Projection: `ALL`
2. **`ResQLink-Volunteers`**
   - Partition key: `volunteerId` (String)
   - GSI: `AvailabilityIndex` — Partition key `availability` (String), Sort key `volunteerId` (String), Projection: `ALL` *(actively queried by `get_available_volunteers()`)*
3. **`ResQLink-Assignments`**
   - Partition key: `assignmentId` (String)
   - GSI 1: `EmergencyAssignmentsIndex` — Partition key `emergencyId` (String), Sort key `createdAt` (String), Projection: `ALL`
   - GSI 2: `VolunteerAssignmentsIndex` — Partition key `volunteerId` (String), Sort key `createdAt` (String), Projection: `ALL`

---

## Step 2 — Lambda Functions (Upload `resqlink-backend-lambda.zip` to all 4)

### 1. `ResQLink-EmergencyFunction`
- **Runtime / Arch:** `Python 3.12` / `x86_64`
- **Handler:** `src.app.lambda_handler`
- **Timeout / Memory:** `60s` / `256 MB`
- **Environment variables:**
  - `EMERGENCIES_TABLE` = `ResQLink-Emergencies`
  - `VOLUNTEERS_TABLE` = `ResQLink-Volunteers`
  - `ASSIGNMENTS_TABLE` = `ResQLink-Assignments`
  - `DYNAMODB_ENDPOINT_URL` = `` (leave empty)
- **IAM permissions (in addition to `AWSLambdaBasicExecutionRole`):**
  - `dynamodb:PutItem` on `arn:aws:dynamodb:ap-southeast-2:<ACCOUNT_ID>:table/ResQLink-Emergencies`
  - `dynamodb:Query` on `arn:aws:dynamodb:ap-southeast-2:<ACCOUNT_ID>:table/ResQLink-Volunteers/index/AvailabilityIndex`
- **API Gateway Route:** `POST /emergencies` (public, no authorizer)

### 2. `ResQLink-VolunteerFunction`
- **Runtime / Arch:** `Python 3.12` / `x86_64`
- **Handler:** `src.app.volunteer_handler`
- **Timeout / Memory:** `60s` / `256 MB`
- **Environment variables:**
  - `VOLUNTEERS_TABLE` = `ResQLink-Volunteers`
  - `DYNAMODB_ENDPOINT_URL` = `` (leave empty)
- **IAM permissions (in addition to `AWSLambdaBasicExecutionRole`):**
  - `dynamodb:PutItem` on `arn:aws:dynamodb:ap-southeast-2:<ACCOUNT_ID>:table/ResQLink-Volunteers`
- **API Gateway Route:** `POST /volunteers` (**CognitoAuthorizer required**)

### 3. `ResQLink-CoordinatorFunction`
- **Runtime / Arch:** `Python 3.12` / `x86_64`
- **Handler:** `src.app.coordinator_handler`
- **Timeout / Memory:** `60s` / `256 MB`
- **Environment variables:**
  - `VOLUNTEERS_TABLE` = `ResQLink-Volunteers`
  - `EMERGENCIES_TABLE` = `ResQLink-Emergencies`
  - `ASSIGNMENTS_TABLE` = `ResQLink-Assignments`
  - `DYNAMODB_ENDPOINT_URL` = `` (leave empty)
- **IAM permissions (in addition to `AWSLambdaBasicExecutionRole`):**
  - `dynamodb:GetItem`, `dynamodb:Scan`, `dynamodb:UpdateItem` on `arn:aws:dynamodb:ap-southeast-2:<ACCOUNT_ID>:table/ResQLink-Volunteers`
  - `dynamodb:GetItem`, `dynamodb:UpdateItem` on `arn:aws:dynamodb:ap-southeast-2:<ACCOUNT_ID>:table/ResQLink-Emergencies`
  - `dynamodb:PutItem` on `arn:aws:dynamodb:ap-southeast-2:<ACCOUNT_ID>:table/ResQLink-Assignments`
- **API Gateway Routes (all require CognitoAuthorizer + Cognito group `coordinator`):**
  - `GET /coordinator/volunteers/pending`
  - `POST /coordinator/volunteers/{volunteerId}/approve`
  - `PATCH /coordinator/volunteers/{volunteerId}/availability`
  - `POST /coordinator/emergencies/{emergencyId}/assign`

### 4. `ResQLink-VolunteerAssignmentFunction`
- **Runtime / Arch:** `Python 3.12` / `x86_64`
- **Handler:** `src.app.volunteer_assignment_handler`
- **Timeout / Memory:** `60s` / `256 MB`
- **Environment variables:**
  - `VOLUNTEERS_TABLE` = `ResQLink-Volunteers`
  - `EMERGENCIES_TABLE` = `ResQLink-Emergencies`
  - `ASSIGNMENTS_TABLE` = `ResQLink-Assignments`
  - `DYNAMODB_ENDPOINT_URL` = `` (leave empty)
- **IAM permissions (in addition to `AWSLambdaBasicExecutionRole`):**
  - `dynamodb:GetItem`, `dynamodb:UpdateItem` on `arn:aws:dynamodb:ap-southeast-2:<ACCOUNT_ID>:table/ResQLink-Assignments`
  - `dynamodb:ConditionCheckItem`, `dynamodb:UpdateItem` on `arn:aws:dynamodb:ap-southeast-2:<ACCOUNT_ID>:table/ResQLink-Volunteers`
  - `dynamodb:UpdateItem` on `arn:aws:dynamodb:ap-southeast-2:<ACCOUNT_ID>:table/ResQLink-Emergencies`
- **API Gateway Routes (CognitoAuthorizer required):**
  - `POST /volunteer/assignments/{assignmentId}/accept`
  - `POST /volunteer/assignments/{assignmentId}/reject`

---

## Step 3 — Cognito User Pool (Region: `ap-southeast-2`)

- User Pool Name: `ResQLink-Users`
- Sign-in option: Email (`UsernameAttributes: [email]`, auto-verify email)
- App Client: `ResQLink-Web-Client` (public client, **no client secret**, enable `ALLOW_USER_SRP_AUTH`, `ALLOW_USER_PASSWORD_AUTH`, `ALLOW_REFRESH_TOKEN_AUTH`)
- Group: `coordinator` (lowercase — required by `backend/src/services/auth_service.py`)

---

## Step 4 — API Gateway (REST API, Stage: `dev`, Region: `ap-southeast-2`)

- Authorizer: `CognitoAuthorizer` (Type: Cognito, Token Source: `Authorization`, pointing to `ResQLink-Users`)
- Enable CORS on all resources for methods `GET,POST,PATCH,OPTIONS` and headers `Content-Type,Authorization`
- Use **Lambda Proxy Integration** on every route so `event["httpMethod"]`, `event["path"]`, `event["pathParameters"]`, `event["body"]`, and `event["requestContext"]["authorizer"]["claims"]` are passed to `src/app.py`.

---

## Configuration Issues / Notes Found

1. **`AWS_DEFAULT_REGION` is a reserved Lambda env var:** You cannot set it manually in the Lambda Console. Deploy the Lambda functions directly in **`ap-southeast-2`** and Lambda sets it automatically.
2. **No external pip packages needed inside the ZIP:** `boto3` and `botocore` are already included in the Lambda `python3.12` runtime.
3. **Permissive CORS (`*`) & `DEBUG` prints:** Existing `app.py` and `dynamodb_service.py` emit `DEBUG` prints to CloudWatch Logs and return `Access-Control-Allow-Origin: *`. Restrict CORS to `https://asavivek.github.io` after testing.
4. **Do NOT commit `backend/dist/`:** Keep `backend/dist/resqlink-backend-lambda.zip` strictly local for Console upload.
