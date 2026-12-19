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

1. **SLA Breach Detection & State Machine Edge-Case Review (`slaService.js`, `stateMachine.js`)**
   - **Task given to Code0:** Review SLA deadline computation, breach freezing on resolved incidents, and lifecycle transitions for edge cases.
   - **How Code0 assisted:** Confirmed the `resolvedAt` freeze logic and flagged that `validateStateTransition` should normalize status strings (`trim().toUpperCase()`) and guard against a missing `incident` object before checking `postmortem`.
   - **Independent verification:** Added the `if (!incident || !incident.postmortem)` guard and status normalization in `stateMachine.js`, then re-ran `slaService.test.js` to confirm all assertions pass.
   - **Outcome:** Harder state-machine validation with zero regressions.

2. **Input Validation & Centralized Error Contract Review (`validate.js`, `errorHandler.js`, `Incident.js`)**
   - **Task given to Code0:** Audit request-body validation, Mongoose schema constraints, and centralized error responses.
   - **How Code0 assisted:** Identified an inconsistency where Zod validation (`validate.js`) returned `{ field, message }` objects while Mongoose `ValidationError` in `errorHandler.js` returned plain strings without field names.
   - **Independent verification:** Updated `errorHandler.js` so Mongoose `ValidationError` returns `{ field: e.path, message: e.message }`, matching `validate.js`, and verified with `incidentApi.test.js`.
   - **Outcome:** Uniform `{ success: false, error, details }` error shape across both Zod and Mongoose layers.

3. **React Timer Cleanup & Markdown Export Review (`useCountdown.js`, `IncidentDetailDrawer.jsx`)**
   - **Task given to Code0:** Audit `useCountdown` interval cleanup and the Markdown postmortem copy/download handlers.
   - **How Code0 assisted:** Verified `clearInterval` cleanup in `useCountdown.js` and flagged three browser edge cases in `IncidentDetailDrawer.jsx`: uncleaned copy-feedback `setTimeout`, silent no-op if `navigator.clipboard` is unavailable, and immediate `URL.revokeObjectURL` potentially racing file downloads.
   - **Independent verification:** Added `copyTimerRef` unmount cleanup, explicit `navigator.clipboard` availability check, filename sanitization, and a 1-second delay before `URL.revokeObjectURL`, then verified with `vite build`.
   - **Outcome:** Safer client-side export and leak-free timer lifecycle.

