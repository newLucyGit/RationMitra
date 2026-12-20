# Ration Mitra (रेशन मित्र)

**AI-Assisted Ration Card Application Review and Workflow Management System**

Ration Mitra is a Marathi-first workflow application prototype designed to support the review and processing of ration card applications by government officers in Maharashtra.

The application provides a central workspace where officers can review applications, manage documents, receive AI-generated assistance at different stages, and make decisions through a role-based workflow.

This project was developed as a technical assessment prototype. It demonstrates a practical application of full-stack development, backend APIs, role-based access control, workflow management, audit logging, and LLM integration.

---

## 1. Problem Statement

Ration card application processing involves multiple review stages and different levels of administrative responsibility.

A workflow application can help organise this process by providing:

- A centralised view of applications and their current status.
- Clearly defined responsibilities for officers at different stages.
- Document management and application review.
- AI-assisted observations to support officers.
- A traceable history of workflow actions and decisions.

Ration Mitra demonstrates how these capabilities can be brought together in a simple, explainable application.

## 2. Key Features

### Application Management
- Create and view ration card applications.
- View applicant and application information.
- Track application status and review progress.
- Search and filter applications.

### Role-Based Access Control
The application supports four roles:

| Role | Responsibility |
|---|---|
| Scrutiny Officer | Initial application review and resubmission handling |
| Reviewing Officer | Document review and progression to final review |
| Decision Officer | Final review and approval or rejection |
| Administrator | Administrative access and application oversight |

Permissions are enforced by the backend, not just by hiding frontend controls.

### Workflow Management
Applications move through defined workflow stages:

`RECEIVED → INITIAL_REVIEW → DOCUMENT_REVIEW → FINAL_REVIEW`

An application can also be returned for corrections or rejected during the applicable stages.

Supported statuses:

- `RECEIVED`
- `INITIAL_REVIEW`
- `DOCUMENT_REVIEW`
- `FINAL_REVIEW`
- `RETURNED`
- `APPROVED`
- `REJECTED`

Officers can:
- Move applications to permitted next stages.
- Approve, reject, or return applications where authorised.
- Provide remarks when performing workflow transitions.
- Resubmit returned applications.
- Review previous workflow events.

### Document Management
- Upload supporting documents.
- View document metadata.
- Download uploaded documents.
- Validate supported file types and file sizes.

### AI-Assisted Review
Ration Mitra integrates a Large Language Model through the Groq API.

AI assistance is available at the relevant review stages. It provides observations and findings to help officers examine application information.

AI analyses are persisted so that officers can revisit previous results.

**Human decision-making is retained throughout the process.** AI output does not automatically approve, reject, or change an application's workflow status.

### Workflow and Audit History
- View the history of application status changes.
- Track actions performed during the workflow.
- Review audit records for application-related activities.

---

## 3. Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | Next.js, React, TypeScript |
| Styling | CSS, Tailwind CSS |
| Backend | Python, FastAPI |
| Database | PostgreSQL |
| ORM | SQLAlchemy |
| Database migrations | Alembic |
| Authentication | JWT |
| Password hashing | Argon2 |
| AI integration | Groq API |
| LLM | `openai/gpt-oss-20b` |
| Containerisation | Docker, Docker Compose |

## 4. Architecture

The application follows a straightforward client-server architecture.

```text
                  RATION MITRA
                       |
          +------------+------------+
          |                         |
      Next.js                  FastAPI
      Frontend                  Backend
          |                         |
          |              +----------+----------+
          |              |          |          |
          |          Authentication Workflow   AI
          |              |          |          |
          +---------- REST API -----+----------+
                                     |
                                PostgreSQL
```

- The Next.js frontend provides the officer workspace and user interface.
- The FastAPI backend handles authentication, validation, permissions, application operations, workflow transitions, and AI requests.
- PostgreSQL stores application data, user information, workflow events, audit records, and AI analysis results.
- Groq provides the LLM integration for AI-assisted review.

## 5. Local Setup

### Prerequisites

Install the following before starting:

- Python 3.11 or later
- Node.js and npm
- Docker Desktop
- Git
- A Groq API key for AI functionality

### Step 1: Clone the repository

```bash
git clone https://github.com/newLucyGit/RationMitra.git
cd RationMitra
```

### Step 2: Configure environment variables

Create a root `.env` file using the provided example:

```bash
cp .env.example .env
```

Update the values in `.env` according to your local environment.

Configure the database connection, authentication secrets, and Groq API key using the variable names defined in `.env.example`.

**Do not commit your actual `.env` file or API credentials.**

### Step 3: Start PostgreSQL

From the project root:

```bash
docker compose up -d
```

This starts the PostgreSQL database defined in `docker-compose.yml`.

### Step 4: Set up the backend

Open a terminal and navigate to the backend directory:

```bash
cd backend
```

Create and activate a virtual environment:

```bash
python3 -m venv .venv
source .venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Apply database migrations:

```bash
alembic upgrade head
```

Start the backend:

```bash
uvicorn app.main:app --reload
```

The backend should be available at:

`http://127.0.0.1:8000`

Interactive API documentation:

`http://127.0.0.1:8000/docs`

### Step 5: Set up the frontend

Open a separate terminal and navigate to the frontend directory:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Configure the frontend API URL in the appropriate environment file:

```env
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
```

Start the frontend:

```bash
npm run dev
```

Open:

`http://localhost:3000`

---

## 6. Demo Accounts and Roles

The application uses role-based authentication.

For demonstration, create or configure local test users with the following roles:

- `scrutiny_officer`
- `reviewing_officer`
- `decision_officer`
- `administrator`

Demo credentials should be configured locally and shared separately when required.

No passwords, API keys, or other sensitive credentials are included in this repository.

## 7. AI Integration: Scope and Limitations

The AI component is intended to assist officers, not replace their judgement.

The current implementation uses available application information, document metadata, workflow history, and previous AI analysis context to generate review assistance.

**Important current limitation:** The AI integration does not perform OCR or extract the actual contents of uploaded PDF or image documents. It analyses available application and document metadata rather than reading the uploaded document contents.

Other limitations:

- AI-generated findings may be inaccurate and require human verification.
- The prototype does not connect to live government databases.
- The prototype does not integrate with Maharashtra RCMS or other government systems.
- It is not intended for processing real citizen data or production government deployment.

## 8. Security and Validation

The prototype includes:

- JWT-based authentication.
- Password hashing using Argon2.
- Backend-enforced role-based permissions.
- Input validation through Pydantic.
- Workflow transition validation.
- Required remarks for workflow transitions.
- Document type and file-size validation.
- Authenticated document access.

These measures support the assessment prototype and should not be interpreted as a complete production security review.

## 9. Project Structure

```text
ration_mitra/
│
├── backend/
│   ├── app/
│   │   ├── api/
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── services/
│   │   └── main.py
│   ├── migrations/
│   └── requirements.txt
│
├── frontend/
│   ├── app/
│   │   ├── applications/
│   │   ├── components/
│   │   ├── login/
│   │   └── lib/
│   └── package.json
│
├── docker-compose.yml
├── .env.example
├── .gitignore
└── README.md
```

## 10. Project Status

Ration Mitra is an assessment-level working prototype.

The implemented functionality includes:

- Authentication and role-based access.
- Application creation and management.
- Multi-stage application workflow.
- Return and resubmission handling.
- Document upload and download.
- AI-assisted review and persisted analysis.
- Workflow history and audit records.
- Dashboard and application-level frontend interfaces.

The core workflow and application functionality have been tested locally.

## 11. Future Improvements

Potential improvements beyond the current assessment scope include:

- OCR and actual document-content extraction.
- Integration with official government systems.
- More comprehensive automated testing.
- Production-grade deployment and monitoring.
- Enhanced Marathi language support and accessibility.
- Advanced document verification and validation.

---

**Ration Mitra (रेशन मित्र)**  
*AI-assisted application review, with human decisions at the centre.*