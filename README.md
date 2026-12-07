# Personal To-Do Manager

A full-stack web application MVP for managing personal tasks across multiple projects with real-time notifications.

**Tech Stack:**
- Backend: Node.js/TypeScript + Express.js + Prisma ORM + SQLite
- Frontend: React 18 + TypeScript + Vite + Tailwind CSS + Zustand
- Authentication: OAuth 2.0 (Google & GitHub)
- Real-Time: WebSocket for notifications
- Testing: Jest (backend), Vitest (frontend)

---

## Quick Start

### Prerequisites
- Node.js 18+ 
- npm or yarn

### Shared Configuration

**Create `.env` file at project root (not tracked in git):**

Both backend and frontend read from a single `.env` file at the project root:

```
project-root/
├── .env              # ← Create here (shared by both)
├── backend/
└── frontend/
```

**`.env` file content:**
```
# Shared OAuth Configuration (both frontend and backend use these)
GOOGLE_CLIENT_ID=""
GOOGLE_REDIRECT_URI="http://localhost:3000/auth/google/callback"
GITHUB_CLIENT_ID=""
GITHUB_REDIRECT_URI="http://localhost:3000/auth/github/callback"

# Backend Secrets (backend only)
JWT_SECRET="your-secret-key-change-in-production"
GOOGLE_CLIENT_SECRET=""
GITHUB_CLIENT_SECRET=""

# Backend Configuration (optional - defaults from config/default.json)
# PORT=3003
# DATABASE_URL="file:./dev.db"
# NODE_ENV="development"
# WS_NOTIFICATION_INTERVAL=30000
```

**Configuration Structure:**

- **Backend:** Reads from root `.env` + `src/config/default.json`
  - Non-secrets: port, intervals, database path (default.json)
  - Secrets: JWT_SECRET, OAuth secrets (.env)
  
- **Frontend:** Reads from root `.env` automatically via Vite
  - Only reads variables prefixed with `VITE_` or public OAuth config

**For MVP demo testing without real OAuth credentials:**
- Leave OAuth CLIENT_ID and CLIENT_SECRET fields empty in `.env`
- Use the **Demo Login** button in the app
- Backend will use demo user data

**For production with real OAuth:**
- Register apps at [Google Cloud Console](https://console.cloud.google.com/) and [GitHub Developer Settings](https://github.com/settings/developers)
- Add your Client ID, Client Secret, and Redirect URI to `.env`
- Backend and frontend will automatically use real OAuth

### Backend Setup

```bash
cd backend
npm install
```

**Initialize Database:**

```bash
npx prisma migrate dev --name init    # Create database tables
npm run build                         # Compile TypeScript
node dist/index.js                    # Start backend on http://localhost:3003
```

### Frontend Setup

```bash
cd ../frontend
npm install
```

**Create `.env.local` file (not tracked in git):**

Create `frontend/.env.local` file with the following content:
```
VITE_API_URL=http://localhost:3003
VITE_WS_URL=ws://localhost:3003/ws
```

**Note:** The `.env.local` file is **not** included in the repository. You **must create it locally** with the correct backend port (3003). This file is used by Vite at build/dev time to configure the API endpoints.

**Start Frontend:**

```bash
npm run dev  # Start dev server (usually on http://localhost:5173)
```

Then:
1. Open the URL shown in terminal (usually `http://localhost:5173`)
2. Click **✨ Demo Login** to authenticate without OAuth credentials
3. Create lists and tasks

---

## Features

### Authentication & Accounts
- ✅ OAuth login with Google and GitHub
- ✅ Session persistence across page refresh
- ✅ Automatic logout capability
- ✅ User profile with display name and avatar

### Lists / Projects
- ✅ Create, rename, and delete lists
- ✅ Cascade delete: deleting a list removes all tasks
- ✅ Task count per list

### Tasks
- ✅ Create, edit, delete tasks
- ✅ Set title, description, due date, priority, status
- ✅ Quick status change from task list (dropdown)
- ✅ Statuses: To Do, In Progress, Done
- ✅ Priorities: Low, Medium, High

### Search & Filters
- ✅ Full-text search by title and description
- ✅ Filter by status
- ✅ Filter by priority
- ✅ Filter by due date (Overdue, Today, Next 7 days, All)
- ✅ Composable filters (AND logic)

### Real-Time Notifications (WebSocket)
- ✅ **Server → Client:**
  - Overdue task notifications (status ≠ Done AND due_date < today)
  - Due soon notifications (status ≠ Done AND due_date ≤ today + 3 days)
- ✅ **Client → Server:**
  - Subscribe message with preferences (interval, notification types)
  - Acknowledge (ack) message for read status
- ✅ Persistent notification banner in app
- ✅ Auto-dismiss after 7 seconds
- ✅ Periodic checks every 30 seconds (configurable)

### UI/UX
- ✅ Modern, responsive design with Tailwind CSS
- ✅ Collapsible sidebar on mobile
- ✅ Loading states and error handling
- ✅ Form validation with feedback
- ✅ Empty states for lists/tasks
- ✅ Color-coded priority levels
- ✅ Formatted due dates

---

## WebSocket Message Formats

### Client → Server: Subscribe

**On connection, client sends:**
```json
{
  "type": "subscribe",
  "preferences": {
    "interval_ms": 30000,
    "notification_types": ["overdue", "due_soon"]
  }
}
```

**Server caches preferences and uses them for filtering.**

### Server → Client: Notification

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

### Client → Server: Acknowledge

```json
{
  "type": "ack",
  "notification_id": "notif_<uuid>"
}
```

---

## API Documentation

### Authentication

| Endpoint | Method | Auth | Description |
|----------|--------|------|-------------|
| `/auth/google/callback` | POST | - | OAuth callback (mock for MVP) |
| `/auth/github/callback` | POST | - | OAuth callback (mock for MVP) |
| `/auth/user` | GET | Required | Get current user profile |
| `/auth/logout` | POST | Required | Logout user |

### Lists

| Endpoint | Method | Auth | Description |
|----------|--------|------|-------------|
| `/lists` | GET | Required | Get all lists for user |
| `/lists` | POST | Required | Create new list |
| `/lists/:id` | PATCH | Required | Update list (rename) |
| `/lists/:id` | DELETE | Required | Delete list (cascade) |

### Tasks

| Endpoint | Method | Auth | Query Params | Description |
|----------|--------|------|--------------|-------------|
| `/tasks` | GET | Required | `listId`, `status`, `priority`, `dueDate`, `search` | Get tasks with filters |
| `/tasks` | POST | Required | - | Create task |
| `/tasks/:id` | PATCH | Required | - | Update task |
| `/tasks/:id` | DELETE | Required | - | Delete task |

**All endpoints require `Authorization: Bearer <token>` header.**

---

## Testing

### Run Tests

```bash
# Backend tests
cd backend
npm test

# Frontend tests
cd ../frontend
npm test
```

### Test Coverage

Backend:
- ✅ **SSO Login Success:** Mock OAuth provider, verify user creation and token issuance
- ✅ **Data Ownership:** Create list and task, verify via API
- ✅ **Authorization:** Cross-user access attempt returns 403
- ✅ **WebSocket Notifications:** Mock clock, test overdue/due-soon detection

---

## Deletion Strategy

**Lists with tasks:** When deleting a list, all associated tasks are automatically deleted (CASCADE DELETE).

This prevents orphaned tasks and ensures data integrity.

---

## Project Structure

```
├── backend/
│   ├── src/
│   │   ├── index.ts              # Express server & WebSocket setup
│   │   ├── middleware/
│   │   │   └── auth.ts           # JWT auth middleware
│   │   ├── routes/
│   │   │   ├── auth.ts           # Auth endpoints
│   │   │   ├── lists.ts          # List CRUD endpoints
│   │   │   └── tasks.ts          # Task CRUD endpoints
│   │   ├── websocket/
│   │   │   └── notifications.ts  # WebSocket handler & notifications
│   │   └── seed.ts               # Sample data seed script
│   ├── prisma/
│   │   └── schema.prisma         # Database schema
│   ├── .env                      # Environment variables
│   ├── package.json
│   └── tsconfig.json
│
├── frontend/
│   ├── src/
│   │   ├── App.tsx               # Main app component
│   │   ├── store.ts              # Zustand state management
│   │   ├── api.ts                # API client & utilities
│   │   ├── pages/
│   │   │   ├── LoginPage.tsx     # OAuth login screen
│   │   │   └── MainPage.tsx      # Main app layout
│   │   ├── components/
│   │   │   ├── TaskList.tsx      # Task list view
│   │   │   ├── TaskModal.tsx     # Create/edit task
│   │   │   ├── Notifications.tsx # Notification banner
│   │   │   └── WebSocketManager.tsx # WebSocket handler
│   │   ├── index.css             # Tailwind imports
│   │   └── main.tsx
│   ├── .env.local                # Environment variables
│   ├── tailwind.config.js
│   ├── vite.config.ts
│   └── package.json
│
└── README.md
```

---

## Development

### Backend - Add a New API Endpoint

1. Create route handler in `src/routes/<resource>.ts`
2. Use `authMiddleware` for protected routes
3. Validate user ownership with `req.userId`
4. Return 403 for unauthorized access

Example:
```typescript
router.get('/:id', authMiddleware, async (req: AuthRequest, res) => {
  const resource = await prisma.resource.findUnique({ where: { id: req.params.id } });
  if (!resource || resource.userId !== req.userId) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  res.json(resource);
});
```

### Frontend - Connect to WebSocket

WebSocketManager component automatically handles:
- Connection on login
- Subscribe message with preferences
- Incoming notifications → Zustand store → UI update
- Reconnection on disconnect

No additional setup needed in components—just use `useAppStore()` to read notifications.

---

## Running the Full Application

**Step-by-step:**

1. **Backend:**
   ```bash
   cd backend
   npm install
   # Create backend/.env (see Backend Setup section)
   npx prisma migrate dev --name init
   npm run build
   node dist/index.js
   ```
   Backend will run on `http://localhost:3003`

2. **Frontend (in a new terminal):**
   ```bash
   cd frontend
   npm install
   # Create frontend/.env.local (see Frontend Setup section)
   npm run dev
   ```
   Frontend will run on a local port (usually `http://localhost:5173`)

3. **Test:**
   - Open frontend URL in browser
   - Click **✨ Demo Login**
   - Create lists and tasks
   - Check real-time notifications via WebSocket

## Known Limitations (MVP)

- OAuth flows work with real providers OR demo mode (see Backend Setup for config)
- No real user data persistence across deployments (SQLite local only)
- WebSocket notifications sent to all connected clients (no per-user filtering on server)
- No task history or audit log
- No collaboration/sharing features
- No mobile app (responsive web only)

---

## OAuth Configuration

### Demo Mode (MVP Testing - Current)

Leave OAuth credentials empty in root `.env`:
```env
GOOGLE_CLIENT_ID=""
GOOGLE_CLIENT_SECRET=""
GITHUB_CLIENT_ID=""
GITHUB_CLIENT_SECRET=""
```

The app will automatically use demo authentication:
- **Demo Login** button: Uses hardcoded demo user data
- **Continue with Google** button: Falls back to demo (when credentials empty)
- **Continue with GitHub** button: Falls back to demo (when credentials empty)
- Perfect for testing without real OAuth apps

### Real OAuth (Production)

To enable real OAuth with live providers:

1. **Create Google OAuth App:**
   - Go to [Google Cloud Console](https://console.cloud.google.com/)
   - Create a new project
   - Enable Google+ API
   - Go to **APIs & Services → Credentials**
   - Click **+ Create Credentials → OAuth 2.0 Client ID → Web application**
   - Add Authorized Redirect URIs:
     - `http://localhost:3000/auth/google/callback`
   - Copy **Client ID** and **Client Secret**

2. **Create GitHub OAuth App:**
   - Go to [GitHub Developer Settings](https://github.com/settings/developers)
   - Click **New OAuth App**
   - Set Authorization callback URL: `http://localhost:3000/auth/github/callback`
   - Copy **Client ID** and **Client Secret**

3. **Add to root `.env`:**
   ```env
   GOOGLE_CLIENT_ID=<your_google_client_id>
   GOOGLE_CLIENT_SECRET=<your_google_client_secret>
   GITHUB_CLIENT_ID=<your_github_client_id>
   GITHUB_CLIENT_SECRET=<your_github_client_secret>
   ```

4. **Restart backend and frontend:**
   - Stop both servers
   - Restart them (they reload `.env`)
   - OAuth automatically switches to real providers

**Note:** Both frontend and backend read `GOOGLE_CLIENT_ID` and `GITHUB_CLIENT_ID` from the same root `.env` file. They must match the values in your OAuth apps.

## Production Checklist

Before deploying to production:

- [ ] Configure real OAuth credentials (see OAuth Configuration section)
- [ ] Use secure database (PostgreSQL, MySQL)
- [ ] Set strong `JWT_SECRET`
- [ ] Configure CORS for frontend domain
- [ ] Enable HTTPS/TLS
- [ ] Set up monitoring and logging
- [ ] Add rate limiting
- [ ] Implement proper session management
- [ ] Add database backups
- [ ] Configure environment variables securely

---

## Troubleshooting

### "Cannot find module '@prisma/client'"
```bash
cd backend
npm install
npm run migrate
```

### "WebSocket connection failed"
- Ensure backend is running on port 3003
- Check `.env.local` in frontend exists and has correct `VITE_WS_URL=ws://localhost:3003/ws`
- Verify `.env.local` was created before starting dev server (Vite reads it at startup)
- Verify token is set in localStorage

### "Demo Login shows 'Authenticating...' forever"
- Check `.env` file exists in `backend/` directory
- Verify backend is running: `http://localhost:3003` should respond
- Check browser DevTools Console for JavaScript errors
- Hard refresh browser with `Ctrl+Shift+R` to clear cached code

### "Port already in use"
If port 3003 or 5173 is already in use:
```bash
# Kill all Node processes
taskkill /IM node.exe /F

# Or use a different port by editing the .env file
PORT=3004  # Change backend port
```

---

## License

MIT

---

**Last Updated:** 2026-12-04  
**Version:** 1.0.0 MVP
