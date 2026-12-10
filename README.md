# MEDIRounds

## What is MEDIRounds?

### Executive Summary

Medical professionals must constantly stay current with new research for treatment of type 2 diabetes. However, the reality of managing multiple patients leaves little to no time for reading through hundreds of publications to find what is actually relevant to their query. Manually searching, filtering, and reading through medical articles to answer a single clinical question can take several hours. Valuable time that most doctors cannot afford.
Our tool, MEDIRounds, should solve this dilemma with a RAG-based AI system built on a closed corpus of type 2 diabetes research topics directly sourced from PubMed’s open access data subset. Rather than being a glorified search engine and returning a list of relevant articles, the tool should synthesize relevant findings across multiple sources into a single, targeted, generated response. Therefore, the process of finding relevant and reputable research is compressed from hours into seconds. Since the corpus is closed and specifically selected, MEDIRounds should only draw from the specific set of PubMed publications it has ingested. If a query falls outside of the ingested publications’ scope, then MEDIRounds should state that it does not have the necessary supporting evidence to generate a response. This response should reduce the risk of hallucinated or unsupported clinical claims . Every response should be traceable back to its source. Allowing doctors to see exactly which publication(s) were sourced to generate the answer, down to the specific passage. This should let them further verify findings rather than blindly trusting an AI generated summary.

### Feature List

#### 1. User Authentication
* The system shall allow users to securely create an account, sign in, and sign out using BetterAuth. User credentials shall be securely stored in PostgreSQL.

#### 2. Chatbox
* The system shall allow users to enter and submit questions about Type II diabetes through a text field and shall generate and display a response based on the submitted query.
* Responses shall include relevant citations and conversation context shall be maintained for follow up questions.

#### 3. Preprompt Tuning (Experience)
* The system shall allow users to select their level of medical experience through their account settings. The selected preference shall be incorporated into the prompt to generate responses with terminology and explanations appropriate to the user’s medical knowledge.

#### 4. Conversation Export 
* The system shall allow users to export their conversations as PDF or Markdown files.
* Exported documents shall include conversation title, user questions, the generated responses, and associated citations.

#### 5. Conversation Timeline
* The system shall display previous research activity, allowing users to easily locate and revisit past conversations. 
* The conversation entries shall include relevant titles and timestamps.

#### 6. User File Upload
* The system shall allow users to upload research articles in PDF format to supplement the existing RAG knowledge base. 
* Uploaded articles shall be processed by the RAG system, allowing users to ask questions about their contents and receive responses that incorporate information from the uploaded material.

#### 7. Research Recommendations
* The system shall provide relevant research questions related to Type II diabetes.
* Users shall be able to select a recommendation to initiate a conversation.

#### 8. Knowledge Vault
* The system shall provide a searchable directory of medical research articles supplied to the RAG system. 
* Users shall be able to browse articles, search by title, and access the original publications through their corresponding PubMed links.

#### 9. Preprompt Tuning (Effort Level)
* The system shall allow users to select between low, medium, and high effort levels when submitting questions. 
* The selected effort level shall be incorporated into the prompt to adjust the depth, complexity, and level of detail of the generated response and the number of sources considered.


## Getting Started

The following are instructions for installing and running MEDIRounds on a local development environment.

### Prerequisites
- [Git](https://git-scm.com/)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (must be running before any `docker compose` command)
- OpenSSL (included with Git Bash on Windows, preinstalled on macOS/Linux)
- For running natively (step 3b) only: Python 3.12+ and Node.js 20.9+

### 1. **Clone the Repo**
- The MEDIRounds main branch will be the most recent development version of the application.
```bash
git clone https://github.com/Veddersboy/MEDIRounds.git
cd MEDIRounds
```

### 2. **Create and update the necessary environment files.**
- Local development of MEDIRounds relies on a certain number of environment files for proper configuration of features and communication with the deployed AI Infrastructure API.
- From the root directory:
```bash
cp .env.example .env
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
```
- Fill in the following fields for these environment files:
  - `BETTER_AUTH_SECRET`: Generate a key with the following command and set `BETTER_AUTH_SECRET` in all three environment files to the same value.
  ```bash
  openssl rand -base64 32        # paste this into every BETTER_AUTH_SECRET
  ```
  - `CHATBOT_API_URL`: This is AI Infra's RAG service URL, and should be provided to you by the team. Copy it into the root and backend environment files.
  - `DEVELOPER_UPLOAD_API_KEY`: This is AI Infra's key for the upload endpoints, allowing developers and users to submit new documents to the RAG service. Copy the key provided by them into the root and backend environment files.
- The root `.env` is used when running through Docker (step 3a); `backend/.env` and `frontend/.env.local` are used when running natively (step 3b). The other values in the examples work as-is for local development.

### 3a. Running MEDIRounds through Docker
- MEDIRounds comes with Dockerfiles for every service, so the whole application starts with one command. These dockerfiles come pre-configured for local development. From the root directory, run:
```bash
docker compose up -d --build
```
- On startup the backend automatically applies any pending database migrations. The first start of the frontend takes a little longer while Next.js compiles.
- Once running:
  - App: http://localhost:3000
  - Backend API: http://localhost:8000
  - pgAdmin: http://localhost:5050 (`admin@local.com` / `admin`)
- If you run into database errors after pulling new changes, reset the database with `docker compose down -v` followed by `docker compose up -d --build`.

### 3b. Running MEDIRounds frontend and backend natively
- Depending on developer hardware, Docker and WSL can run out of memory causing the application to crash. If this happens to you, run only the database in Docker and run the backend and frontend natively. The commands below are for PowerShell on Windows.
- From the root directory, stop any running app containers and start only the database services:
```powershell
docker compose down
docker compose up -d postgres pgadmin
```
- Start a new terminal for running the backend.
```powershell
cd backend
python -m venv ..\.venv
..\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
$env:DATABASE_URL = "postgresql+asyncpg://medirounds_app:pasword123@localhost:5432/medirounds_db" # You have to repoint this environmnent variable towards localhost (instead of docker) for each new backend terminal session.
alembic upgrade head
uvicorn app.main:app --reload --port 8000
```
- In a second terminal, start the frontend:
```powershell
cd frontend
npm install
npm run dev
```
- On macOS/Linux, activate the virtual environment with `source ../.venv/bin/activate` and set the database URL with `export DATABASE_URL="postgresql+asyncpg://medirounds_app:pasword123@localhost:5432/medirounds_db"`.
- The app is then available at http://localhost:3000.

## Known Bugs

### 1. Effort Level Tuning behaves abnormally due to guardrails
- The addition of new guardrails from the AI infrastructure team posed conflicts with how the prompt tuning of our effort level changes worked.

### 2. User Upload can create race condition
- the system treats every chat submission, including file uploads, as a prompt, users cannot upload a file independently before submitting a query. As a result, the prompt executes immediately without waiting for the file to finish processing. As a workaround, users must upload the file first, dismiss the resulting "no context" warning, and then submit their question in a follow-up message to receive an accurate answer.
