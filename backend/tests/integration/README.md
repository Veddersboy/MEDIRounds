# MediRounds Integration Tests

## Overview

The integration test suite verifies communication between the MediRounds frontend, backend, PostgreSQL database, and AI Infra API.

The suite includes nine tests covering database connectivity, authentication, conversation management, research recommendations, experience tuning, effort-level tuning, and research document uploads.

## Prerequisites

- Docker Desktop
- Python and a configured virtual environment
- Backend Python dependencies
- Valid AI Infra API credentials
- A configured root `.env` file

## Step 1: Configure environment variables

Use `.env.example` as a reference to configure the root `.env` file.

Obtain the chatbot and developer upload API keys from the AI Infra team.

## Step 2: Start the integration testing environment

From the project root, run:

```bash
docker compose -f docker-compose.yml \
-f docker-compose.integration.yml up -d --build
```

The integration-specific configuration corrects local port mappings and starts the frontend development server without modifying the production Dockerfiles.

## Step 3: Verify connectivity

```bash
curl -I http://localhost:3000
curl -i http://localhost:8000/health/db
```

The backend health endpoint should return HTTP 200 and confirm that the database is connected.

## Step 4: Configure the test PDF

From the project root:

```bash
export TEST_PDF_PATH="$(pwd)/fixtures/synthetic-research-article.pdf"
```

## Step 5: Set up Python dependencies

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m pip install pytest
```

## Step 6: Run integration tests

```bash
RUN_LIVE_TESTS=1 RUN_RAG_TESTS=1 \
python -m pytest tests/integration -v --tb=short
```

## Known Limitations

- Research recommendation generation may intermittently fail because of inconsistent AI-generated response formats.
- Authentication rate limiting may affect tests that create multiple accounts in rapid succession. Allow the rate-limit window to expire before retrying affected tests.
- The live PDF upload test requires valid developer credentials from AI Infra.
- These tests create test accounts and send synthetic research data to the configured AI Infra service. Only run them against authorized testing environments.

## Deployment Safety

The integration-specific Docker configuration is explicitly selected when running tests. Production Dockerfiles and deployment settings remain unchanged. Authentication rate limiting should remain enabled in production.