# IncidentFlow — Incident Triage, SLA & Postmortem Control Plane

**IncidentFlow** is a full-stack MERN (MongoDB, Express.js, React.js, Node.js) incident management and reliability tracking platform built for engineering, SRE, and DevOps teams. It replaces ad-hoc chat threads with structured incident lifecycles, automated SLA breach detection, attachable runbook checklists, immutable audit timelines, and exportable postmortems.

---

## Features & Functionality

- **Live Incident Triage Board:** Searchable and filterable by severity (`SEV1`–`SEV4`), lifecycle status, and service, with live 1-second SLA countdown timers.
- **Deterministic Incident Lifecycle State Machine:** Enforces valid transitions (`OPEN` $\rightarrow$ `INVESTIGATING` $\rightarrow$ `MITIGATED` $\rightarrow$ `RESOLVED` $\rightarrow$ `POSTMORTEM_COMPLETE`) and prevents closing postmortems without a saved summary and root cause.
- **Automated SLA & Reliability Analytics:** Computes severity-based SLA deadlines (`SEV1`: 30m, `SEV2`: 120m, `SEV3`: 480m, `SEV4`: 1440m), SLA compliance %, Mean Time to Acknowledge (MTTA), and Mean Time to Resolve (MTTR).
- **Runbook Checklist Library:** Create reusable service runbooks, attach them to incidents, and track step-by-step completion with responder attribution.
- **Immutable Audit Timeline:** Every incident creation, status change, runbook attachment, step toggle, and responder note is recorded chronologically.
- **Postmortem Builder & Markdown Export:** Capture executive summary, root cause, customer impact, and action items, then copy or download as a `.md` report.

---

## Technologies Used

- **Database:** MongoDB + Mongoose ODM (with `mongodb-memory-server` support for zero-setup evaluation and isolated integration testing)
- **Backend:** Node.js, Express.js, Zod (request validation), Helmet, CORS
- **Frontend:** React.js (Vite), Lucide React icons, modern CSS custom properties
- **Testing:** Jest, Supertest, `mongodb-memory-server`

---

## Application Architecture

```text
incidentflow/
├── backend/
│   ├── src/
│   │   ├── config/          # Constants (SLA targets, state transitions) & DB connector
│   │   ├── models/          # Mongoose schemas: Incident, TimelineEvent, Runbook
│   │   ├── services/        # SLA/MTTR engine, state-machine guard, seed service
│   │   ├── controllers/     # HTTP handlers for incidents, runbooks, analytics
│   │   ├── middleware/      # Zod body validation & centralized error handling
│   │   ├── routes/          # Express REST routers (/api/incidents, /api/runbooks, /api/analytics)
│   │   ├── app.js           # Express app configuration
│   │   └── server.js        # Server bootstrap & graceful shutdown
│   └── tests/               # Unit tests (slaService) & API integration tests (Supertest)
└── frontend/
    └── src/
        ├── api/client.js    # Centralized fetch wrapper with structured error handling
        ├── hooks/           # useCountdown live SLA tick hook
        ├── utils/           # SLA duration formatters & Markdown postmortem builder
        └── components/      # Navbar, MetricsStrip, IncidentTable, Modal, DetailDrawer, RunbookManager
```

---

## Setup & Installation

### Prerequisites
- Node.js `v20+` (tested on `v24.21.0`)
- npm `v10+`
- MongoDB (local `mongod` or MongoDB Atlas URI) — *optional if `USE_IN_MEMORY_DB=true` is set in `backend/.env`*

### 1. Install Backend Dependencies
```bash
cd backend
npm install
```
Copy `.env.example` to `.env` and configure:
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/incidentflow
USE_IN_MEMORY_DB=true
CORS_ORIGIN=http://localhost:5173
```
*(Set `USE_IN_MEMORY_DB=false` to connect to a persistent local or Atlas MongoDB instance.)*

### 2. Install Frontend Dependencies
```bash
cd ../frontend
npm install
```

---

## Running the Application

### Start the Backend API
```bash
cd backend
npm run dev
```
The API starts on `http://localhost:5000` and automatically seeds 3 sample runbooks and 3 realistic incidents on an empty database.

### Start the React Frontend
```bash
cd frontend
npm run dev
```
Open `http://localhost:5173` in your browser.

### Run Automated Tests
```bash
cd backend
npm test
```

**Verified Test Coverage:**
- `tests/slaService.test.js` — Unit tests for SLA deadlines (`SEV1`–`SEV4`), breach detection (including freezing resolved incidents at `resolvedAt`), MTTA/MTTR math, and state-machine transition guards.
- `tests/incidentApi.test.js` — Supertest + `mongodb-memory-server` integration tests covering input validation (`400`), invalid state transitions (`409`), runbook creation/attachment, step toggling, postmortem saving, timeline logging, and analytics aggregation.

---

## Screenshots & Demonstration

### 1. Live Incident Triage Board & SLA Countdowns
![IncidentFlow Triage Board](docs/screenshots/triage-board.png)

### 2. Incident Detail Drawer, Runbook Checklist & Audit Timeline
![Incident Detail Drawer](docs/screenshots/incident-drawer.png)

### 3. Runbook Template Library
![Runbook Manager](docs/screenshots/runbook-manager.png)

---

## Known Limitations

1. **No Authentication / RBAC:** Responder identity is currently selected via the "Acting as" / Commander input field rather than JWT-backed login sessions.
2. **Polling vs. WebSockets:** The UI refreshes dashboard state after mutations and uses a client-side 1-second timer for SLA countdowns; multi-user real-time push updates via WebSockets are not included in this 72-hour MVP.
3. **In-Memory Fallback Persistence:** When `USE_IN_MEMORY_DB=true`, data resets when the backend process restarts; use a real `MONGO_URI` for persistent storage.

---

## AI Development Experience (Code0 VS Code Extension)

During development in VS Code, the **Code0** extension was used as a pair-programming assistant while I retained full ownership of architecture, validation rules, and verification.

### Specific Code0 Development Activities

1. **Mongoose Schema & Index Design (`Incident`, `TimelineEvent`, `Runbook`)**
   - **Task given to Code0:** Draft Mongoose schemas with appropriate field constraints and compound indexes for filtering incidents by status, severity, and creation time.
   - **How Code0 assisted:** Generated initial schema definitions and suggested the `{ status: 1, severity: 1, createdAt: -1 }` compound index.
   - **Independent verification:** Reviewed enum constraints against `constants.js` and verified that `TimelineEvent` omits `updatedAt` to preserve an append-only audit trail.
   - **Outcome:** Clean, validated data models with zero schema drift.

2. **Deterministic State Machine & SLA Calculation Logic**
   - **Task given to Code0:** Implement transition validation (`validateStateTransition`) and SLA/MTTR calculation helpers.
   - **How Code0 assisted:** Scaffolded the transition map and `evaluateSlaStatus` helper.
   - **Independent verification:** Identified an edge case where resolved incidents would continue counting toward SLA breach if evaluated against `Date.now()`; updated `evaluateSlaStatus` to freeze evaluation at `incident.resolvedAt` and wrote unit tests in `slaService.test.js` to prove it.
   - **Outcome:** Accurate SLA compliance and MTTR metrics across active and resolved incidents.

3. **Zod Input Validation & Centralized Error Middleware**
   - **Task given to Code0:** Create reusable request-body validation middleware and Express error formatting for Mongoose `CastError` and duplicate key (`11000`) errors.
   - **How Code0 assisted:** Generated the `validateBody` wrapper and error status mappings.
   - **Independent verification:** Tested malformed payloads and invalid MongoDB ObjectIds via Supertest to confirm `400` and `409` JSON responses without leaking stack traces.
   - **Outcome:** Consistent `{ success: false, error, details }` API error contract.

4. **React Live SLA Countdown Hook & Detail Drawer Refactoring**
   - **Task given to Code0:** Extract the 1-second SLA countdown timer into a reusable hook and wire the incident detail drawer actions.
   - **How Code0 assisted:** Suggested `useCountdown` and the Markdown export formatter.
   - **Independent verification:** Verified interval cleanup on unmount to prevent memory leaks and tested all workflows (status transitions, runbook step toggles, postmortem save/export) end-to-end.
   - **Outcome:** Responsive, leak-free UI with clean separation between API client, hooks, and components.

