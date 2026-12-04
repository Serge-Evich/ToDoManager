# Technical Specification: Personal To-Do Manager

## 1. Executive Summary

**Project:** Personal To-Do Manager - Full-Stack Web Application MVP

**Purpose:** Deliver a working end-to-end product demonstration (frontend + backend + persistence + tests) showing practical full-stack implementation using Claude Code.

**Business Scenario:** Users manage personal work across multiple projects, requiring a system to plan tasks, set priorities and deadlines, and quickly identify what requires attention today and this week.

**Scope:** 
- Multi-user authentication via OAuth (Google & GitHub)
- Project/list management with cascade delete handling
- Task CRUD operations with status, priority, and due dates
- Real-time WebSocket notifications for overdue/due-soon tasks
- Search and filtering capabilities
- Responsive, modern UI with form validation
- Comprehensive test coverage
- Local deployment with documentation

---

## 2. Core System Requirements

### 2.1 Multi-User & Data Privacy

- System supports multiple independent users
- Each user sees only their own data (strict authorization enforcement)
- No data sharing, invitations, or public access
- User profile persisted with minimal required fields:
  - `provider` (enum: google | github)
  - `provider_user_id` (unique identifier from OAuth provider)
  - `email` (optional, if provided by provider)
  - `display_name`
  - `avatar_url` (optional)

### 2.2 Authentication & Sessions

**OAuth Integration:**
- Support Google OAuth (OpenID Connect)
- Support GitHub OAuth
- Logout functionality
- Session/token-based persistence across page refresh

**Backend Implementation:**
- Secure OAuth callback handling
- Token storage strategy (session-based recommended for MVP)
- User profile creation on first login
- Authorization middleware on all endpoints

---

## 3. Functional Specification

### 3.1 Lists / Projects

| Operation | Requirement |
|-----------|-------------|
| Create | User can create a new list/project with a title |
| Rename | User can edit the list/project name |
| Delete | User can delete a list; must follow one deletion strategy (documented in README) |
| Delete Strategy Options | (1) Cascade delete all tasks, OR (2) Block deletion if tasks exist |

### 3.2 Tasks

**Data Model:**
- Belongs to exactly one list/project
- Fields: `title`, `description`, `status`, `due_date`, `priority`
- Status enum: `todo`, `in_progress`, `done`
- Priority enum: `low`, `medium`, `high`

**Operations:**
| Operation | Requirement |
|-----------|-------------|
| Create | Add task to selected list |
| Read | Retrieve task details |
| Update | Edit any task field |
| Delete | Remove task from list |
| Quick Status Change | Change status directly from task list view (no modal) |

### 3.3 Search & Filters

| Filter Type | Behavior |
|-------------|----------|
| Search | Full-text search across task titles and descriptions |
| By Status | Filter: To Do, In Progress, Done |
| By Priority | Filter: Low, Medium, High |
| By Due Date | Overdue, Today, Next 7 days, All |
| Composable | Filters and search combine (AND logic) |

### 3.4 Real-Time WebSocket Notifications

**Purpose:** Provide server-to-client and client-to-server two-way communication.

**Server → Client Notifications:**
- Sent when user is WebSocket-connected
- **Notification Types (minimum):**
  - Overdue: status ≠ Done AND due_date < today
  - Due Soon: status ≠ Done AND due_date ≤ today + 3 days
- Client displays notifications (toast, banner, or panel)

**Client → Server Messages (required for truly two-way):**
- **Subscribe Message** (on connection):
  - Format: `{ type: "subscribe", preferences: { interval_ms: <ms>, notification_types: ["overdue", "due_soon"] } }`
  - Purpose: Allow client to configure notification preferences
  - Effect: Server uses preferences to filter notification delivery
  
- **Acknowledge Message** (optional secondary):
  - Format: `{ type: "ack", notification_id: <id> }`
  - Purpose: Mark notification as read (affects UI state, not persistence)

**Server Scheduling:**
- On connection: Send initial batch of matching notifications
- While connected: Repeat check at developer-chosen interval (documented in README, recommended 30-60 seconds)
- Stateless: Notifications sent on each check; client tracks read state locally

---

## 4. API Specification

### 4.1 Authentication Endpoints

```
POST /auth/google/callback
  Input: { code, state }
  Output: { user_id, auth_token, user: { ... } }

POST /auth/github/callback
  Input: { code, state }
  Output: { user_id, auth_token, user: { ... } }

POST /auth/logout
  Input: (requires auth header)
  Output: { success: true }

GET /auth/user
  Input: (requires auth header)
  Output: { user: { id, email, display_name, avatar_url, provider } }
```

### 4.2 Lists / Projects Endpoints

```
GET /lists
  Auth: Required
  Output: [ { id, title, task_count, created_at } ]

POST /lists
  Auth: Required
  Input: { title }
  Output: { id, title, ... }

PATCH /lists/:id
  Auth: Required
  Input: { title }
  Output: { id, title, ... }

DELETE /lists/:id
  Auth: Required
  Output: { success: true } OR { error: "Cannot delete list with tasks" }
```

### 4.3 Tasks Endpoints

```
GET /lists/:list_id/tasks
  Auth: Required
  Query: ?status=&priority=&due_date_filter=&search=
  Output: [ { id, title, description, status, priority, due_date, ... } ]

POST /lists/:list_id/tasks
  Auth: Required
  Input: { title, description?, due_date?, priority }
  Output: { id, ... }

GET /tasks/:id
  Auth: Required
  Output: { id, title, description, status, priority, due_date, list_id }

PATCH /tasks/:id
  Auth: Required
  Input: { title?, description?, status?, priority?, due_date? }
  Output: { id, ... }

DELETE /tasks/:id
  Auth: Required
  Output: { success: true }
```

### 4.4 Authorization Enforcement

- Every endpoint validates user ownership of list/task before operation
- Invalid user IDs or cross-user access attempts return 403 Forbidden
- WebSocket connections authenticated and filtered per user

---

## 5. UI/UX Specification

### 5.1 Layout & Core Screens

**Authentication Screen:**
- "Continue with Google" button (links to OAuth)
- "Continue with GitHub" button (links to OAuth)
- Professional branding and loading state

**Main Application Layout:**
- Left sidebar: Lists/projects navigation (collapsible on mobile)
- Main area: Task list for selected project
- Responsive: Sidebar collapses to menu icon on screens < 768px

**Task List View:**
- Table or card layout displaying tasks with:
  - Title (clickable to edit or expandable details)
  - Status (quick-change dropdown or button)
  - Priority (visual indicator + text)
  - Due date (formatted, color-coded for overdue/due-soon)
  - Actions (edit, delete)
- Inline or header search input
- Filter controls (status, priority, due date category)
- Notifications panel/banner visible and persistent

**Task Create/Edit UI:**
- Modal, drawer, or separate page (developer's choice)
- Fields: Title, Description, Due date (date picker), Priority (dropdown), Status
- Form validation feedback (required fields, date format)
- Submit and cancel buttons

**Notifications UI:**
- Toast notifications or persistent panel
- Shows notification type (Overdue / Due Soon)
- Displays affected tasks
- Mark as read functionality
- Auto-dismiss after 5-10 seconds (or allow user dismiss)

### 5.2 Modern & Styled Requirements

**Typography & Spacing:**
- Consistent font family and sizes across screens
- Coherent margin/padding system (8px, 16px, 24px grid)
- Clear visual hierarchy

**Interactive States:**
- Visible hover states on clickable elements (buttons, links, table rows)
- Focus states for keyboard navigation
- Active/selected states for navigation items

**Empty States:**
- "No lists yet" message when user has no projects
- "No tasks in this list" message
- "No results match your search" with filtered conditions shown

**Loading States:**
- Loading spinner or skeleton for task list on first load
- Disabled buttons during async operations
- Clear indication of in-flight requests

**Responsive Behavior:**
- Mobile (<768px): Sidebar → hamburger menu, full-width task list
- Tablet (768px-1024px): Sidebar visible but narrower
- Desktop (>1024px): Sidebar + main area side-by-side

---

## 6. Backend Technical Requirements

### 6.1 Stack & Architecture

**Recommended Stack:**
- Node.js/TypeScript (Express or similar) + PostgreSQL/SQLite
- Alternatives accepted (Python/FastAPI, Go/Gin, Rust/Actix) if fully documented

**API Type:**
- REST API (or equivalent HTTP API)
- WebSocket for real-time notifications

**Key Libraries:**
- OAuth/OpenID libraries (google-auth-library, @octokit/oauth)
- WebSocket library (ws, Socket.IO optional but accepted)
- Database ORM (Prisma, SQLAlchemy, Diesel recommended)
- Validation library (zod, pydantic, etc.)

### 6.2 Security & Authorization

- Hash/salt passwords NOT required (OAuth only)
- Validate `Authorization: Bearer <token>` header on protected endpoints
- Verify token ownership and validity
- Enforce user_id filtering on all queries (never return another user's data)
- Validate and sanitize input (SQL injection, XSS prevention)
- Return clear error messages without exposing internals

### 6.3 Data Persistence

- Database: PostgreSQL, MySQL, SQLite, or equivalent
- Tables: users, lists, tasks (at minimum)
- Schema:
  ```
  users:
    - id (PK)
    - provider (google|github)
    - provider_user_id (unique per provider)
    - email
    - display_name
    - avatar_url
    - created_at

  lists:
    - id (PK)
    - user_id (FK → users)
    - title
    - created_at
    - updated_at

  tasks:
    - id (PK)
    - list_id (FK → lists)
    - title
    - description (nullable)
    - status (todo|in_progress|done)
    - priority (low|medium|high)
    - due_date (nullable, date only)
    - created_at
    - updated_at
  ```

### 6.4 Sample Data

Provide one of:
1. Seed script (e.g., `npm run seed`) that populates test data
2. "Create Sample Data" endpoint (POST /dev/seed — dev-only)
3. Clear manual SQL insert steps in README

---

## 7. WebSocket Specification

### 7.1 Connection & Authentication

```
WSS (or WS for local): /ws
Query: ?token=<auth_token>
On Connect: Server verifies token, subscribes user to notifications
```

### 7.2 Message Formats

**Client → Server: Subscribe**
```json
{
  "type": "subscribe",
  "preferences": {
    "interval_ms": 30000,
    "notification_types": ["overdue", "due_soon"]
  }
}
```
Effect: Server caches preferences and uses them for filtering.

**Server → Client: Notification**
```json
{
  "type": "notification",
  "id": "notif_<uuid>",
  "notification_type": "overdue" | "due_soon",
  "tasks": [
    {
      "id": "task_id",
      "title": "Task Title",
      "due_date": "2026-12-01",
      "list_name": "Project Name"
    }
  ],
  "timestamp": "2026-12-04T14:30:00Z"
}
```

**Client → Server: Acknowledge**
```json
{
  "type": "ack",
  "notification_id": "notif_<uuid>"
}
```
Effect: Server logs acknowledgment; client marks notification as read in UI.

### 7.3 Server Behavior

- On client connect (after subscribe message):
  - Immediately send all matching notifications from current check
  - Begin periodic check at configured interval (default: 30 seconds)

- On periodic interval:
  - Query tasks matching criteria (overdue, due_soon)
  - Send notifications for new matches
  - Track sent notifications per connection (don't re-send same notification within session)

- On client disconnect:
  - Clean up connection state

---

## 8. Frontend Technical Requirements

### 8.1 Stack & Architecture

**Recommended Stack:**
- React 18+ with TypeScript
- CSS-in-JS (Tailwind, styled-components) or CSS modules
- State management: React Context or simple custom hooks
- HTTP client: fetch API or axios
- WebSocket client: native WebSocket API or Socket.IO

**Build & Tooling:**
- Vite or Create React App
- npm/yarn for package management

### 8.2 Key Features

- OAuth login flow with redirects (no iframe)
- Real-time WebSocket connection management
- Local state for notification read/unread
- Form validation with user feedback
- Loading and error states
- Mobile-responsive layout

---

## 9. Testing Specification

### 9.1 Required Test Coverage

Each test should be automated and runnable locally.

**Test 1: SSO Login Success Path**
- Scenario: User logs in with Google credentials (mocked provider response)
- Verification: User profile created, authentication token issued, user redirected to main app
- Implementation: Mock OAuth provider endpoint, verify user record in database

**Test 2: User Owns Data - Create List and Task**
- Scenario: Authenticated user creates a list, then a task in that list
- Verification: List and task are persisted with correct ownership, retrievable via API
- Implementation: Create user, authenticate, POST /lists, POST /tasks, verify via GET

**Test 3: Authorization Enforcement**
- Scenario: User A attempts to access User B's list or task
- Verification: Request returns 403 Forbidden, User B's data remains private
- Implementation: Create two users, generate tokens, attempt cross-user GET/PATCH, verify rejection

**Test 4: WebSocket Notifications**
- Scenario: Client connects, server identifies overdue and due-soon tasks, notifies client
- Verification: Client receives correct notification format with matching tasks
- Implementation: Mock clock or time-travel library to control dates, connect WebSocket client, verify messages
- Alternative: Mock task data with specific due dates, verify server sends notifications

### 9.2 Test Command

Document and ensure the following works:
```bash
npm test
# or
pytest tests/
# or equivalent for chosen stack
```

Provide clear test output with pass/fail counts.

---

## 10. Deployment & Configuration

### 10.1 Environment Variables

**Backend (documented in README):**

**Google OAuth:**
```
GOOGLE_CLIENT_ID=<from Google Cloud Console>
GOOGLE_CLIENT_SECRET=<from Google Cloud Console>
GOOGLE_REDIRECT_URI=http://localhost:3000/auth/google/callback
```

**GitHub OAuth:**
```
GITHUB_CLIENT_ID=<from GitHub Developer Settings>
GITHUB_CLIENT_SECRET=<from GitHub Developer Settings>
GITHUB_REDIRECT_URI=http://localhost:3000/auth/github/callback
```

**General:**
```
DATABASE_URL=postgresql://user:password@localhost/todo_db
JWT_SECRET=<random_string>
NODE_ENV=development
PORT=3001
```

**Frontend (documented in README):**
```
VITE_API_URL=http://localhost:3001
VITE_WS_URL=ws://localhost:3001/ws
```

### 10.2 Local Run Instructions

**README Section: "Getting Started"**

1. Prerequisites: Node.js 18+, npm, Docker/Docker Compose (optional)
2. Backend Setup:
   - `cd backend && npm install`
   - Create `.env` file with environment variables
   - Run migrations: `npm run migrate`
   - Seed data: `npm run seed`
   - Start: `npm run dev`
3. Frontend Setup:
   - `cd frontend && npm install`
   - Create `.env.local` with environment variables
   - Start: `npm run dev`
4. Access: `http://localhost:3000`
5. Run tests: `npm test` (from root or respective directory)

### 10.3 Docker (Optional)

If provided, include:
- `Dockerfile` for backend
- `Dockerfile` for frontend (or nginx base)
- `docker-compose.yml` orchestrating backend, frontend, and database
- Instructions: `docker-compose up --build`

If containerization is not feasible, note in README with reason.

---

## 11. Deliverables Checklist

### 11.1 Source Code

- [ ] Complete working MVP deployed locally
- [ ] Git repository with clean commit history
- [ ] `.gitignore` excludes node_modules, .env files, build artifacts

### 11.2 Documentation

- [ ] **README.md** at repository root containing:
  - [ ] Project overview and business scenario
  - [ ] Local run instructions (backend and frontend setup)
  - [ ] Google OAuth configuration steps
  - [ ] GitHub OAuth configuration steps
  - [ ] WebSocket message formats and notification rules
  - [ ] Deletion strategy for lists (cascade or block)
  - [ ] API description (brief, endpoint summary, or link to OpenAPI/Postman)
  - [ ] How to run tests with example output
  - [ ] Notes on containerization (included or skipped + reason)

- [ ] **API Documentation** (choose one):
  - [ ] OpenAPI/Swagger specification (YAML/JSON)
  - [ ] Postman collection (JSON export)
  - [ ] README section with curl examples and status codes

- [ ] **Database Schema** diagram or SQL DDL file

### 11.3 Tests

- [ ] At least 4 passing tests covering required scenarios
- [ ] Test command documented and runnable: `npm test` or equivalent
- [ ] Test output shows test names and pass/fail counts

### 11.4 Quality Gates (Acceptance Criteria)

- [ ] New user logs in with Google successfully
- [ ] New user logs in with GitHub successfully
- [ ] Logged-in user creates a list
- [ ] Logged-in user creates tasks in the list
- [ ] User can search tasks by title/description
- [ ] User can filter tasks by status, priority, due date
- [ ] Data is private per user (authorization verified)
- [ ] WebSocket connection establishes and receives notifications
- [ ] Client sends subscribe message, server responds with notifications
- [ ] All tests pass locally
- [ ] README is sufficient for another developer to run app without ambiguity

---

## 12. Technology Decisions (Developer's Choice)

The following are open for developer selection and must be documented:

1. **Backend Framework & Language:** Node.js/TypeScript, Python/FastAPI, Go/Gin, Rust, etc.
2. **Database:** PostgreSQL, MySQL, SQLite, MongoDB, etc.
3. **Frontend UI Library:** React, Vue, Svelte, plain HTML/JS, etc.
4. **CSS Approach:** Tailwind CSS, styled-components, Sass, plain CSS, etc.
5. **State Management:** React Context, Redux, Zustand, MobX, etc.
6. **Authentication Strategy:** JWT (token), session cookies, or other
7. **WebSocket Library:** Native WebSocket, Socket.IO, ws library, etc.
8. **Hosting for Local Run:** Development mode only (no production deployment required)

---

## 13. Known Constraints & Assumptions

- **Local deployment only** — no cloud hosting required for MVP
- **Single-machine test environment** — concurrent user testing not required
- **No real-time collaborative editing** — notifications only, not live sync
- **OAuth only** — no username/password authentication
- **Minimal analytics** — no tracking or telemetry required
- **MVP scope** — no mobile app, desktop app, or browser extensions

---

## 14. Success Criteria

The MVP is complete when:
1. All 4 required automated tests pass
2. User can complete the full workflow: login → create list → create tasks → search/filter → receive notifications
3. Data privacy is verified (cross-user access rejected)
4. WebSocket notifications function end-to-end
5. README allows another developer to run the app locally without guidance
6. Code is in a Git repository with clear commit history

---

**Document Version:** 1.0  
**Status:** Ready for Development  
**Last Updated:** 2026-12-04
