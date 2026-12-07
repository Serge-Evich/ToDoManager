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

### Environment Configuration

**Backend Configuration:**

Create `backend/.env` file (not tracked in git):

```env
# OAuth Configuration (Real or Demo)
GOOGLE_CLIENT_ID="your_google_client_id"
GOOGLE_CLIENT_SECRET="your_google_client_secret"
GOOGLE_REDIRECT_URI="http://localhost:3003/auth/google/callback"
GITHUB_CLIENT_ID="your_github_client_id"
GITHUB_CLIENT_SECRET="your_github_client_secret"
GITHUB_REDIRECT_URI="http://localhost:3003/auth/github/callback"

# Backend Secrets
JWT_SECRET="your-secret-key-change-in-production"

# Backend Configuration
PORT=3003
DATABASE_URL="file:./prisma/dev.db"
NODE_ENV="development"
WS_NOTIFICATION_INTERVAL=30000
```

**Frontend Configuration:**

Create `frontend/.env` file (not tracked in git):

```env
# Frontend API Endpoints
VITE_API_URL="http://localhost:3003"
VITE_WS_URL="ws://localhost:3003/ws"

# OAuth Configuration (Frontend uses same values as backend)
VITE_GOOGLE_CLIENT_ID="your_google_client_id"
VITE_GOOGLE_REDIRECT_URI="http://localhost:3003/auth/google/callback"
VITE_GITHUB_CLIENT_ID="your_github_client_id"
VITE_GITHUB_REDIRECT_URI="http://localhost:3003/auth/github/callback"
```

**Demo Mode (MVP Testing):**
- Leave `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` empty in `backend/.env`
- Leave `VITE_GOOGLE_CLIENT_ID` and `VITE_GITHUB_CLIENT_ID` empty in `frontend/.env`
- Use the **✨ Demo Login** button in the app
- Backend will use demo user data for all OAuth flows

**Real OAuth (Production):**
- Register apps at [Google Cloud Console](https://console.cloud.google.com/) and [GitHub Developer Settings](https://github.com/settings/developers)
- Add credentials to both `backend/.env` and `frontend/.env`
- Restart both servers for changes to take effect

### Backend Setup

```bash
cd backend
npm install
```

**Create `.env` file (see Environment Configuration section above)**

**Initialize Database:**

```bash
npx prisma migrate dev --name init   # Create database tables
npm run dev                           # Start backend on http://localhost:3003
```

**To browse database:**
```bash
npx prisma studio   # Opens UI at http://localhost:5555
```

### Frontend Setup

```bash
cd ../frontend
npm install
```

**Create `.env` file (see Environment Configuration section above)**

**Start Frontend:**

```bash
npm run dev   # Start dev server on http://localhost:5173
```

**Using the App:**
1. Open `http://localhost:5173` in browser
2. Click **✨ Demo Login** (for demo mode) or **Continue with Google** (for real OAuth if credentials configured)
3. Create lists and tasks
4. Check real-time notifications from WebSocket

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
| `/auth/google/callback` | GET | - | OAuth browser redirect callback |
| `/auth/google/callback` | POST | - | Demo OAuth for testing (returns JSON) |
| `/auth/github/callback` | GET | - | OAuth browser redirect callback |
| `/auth/github/callback` | POST | - | Demo OAuth for testing (returns JSON) |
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

**Prerequisites:** 
- Node.js 18+
- Google OAuth credentials (optional, demo mode works without)
- GitHub OAuth credentials (optional, demo mode works without)

**Step-by-step:**

1. **Backend (Terminal 1):**
   ```bash
   cd backend
   npm install
   npx prisma migrate dev --name init   # Create database
   npm run dev                           # Start on http://localhost:3003
   ```

2. **Frontend (Terminal 2):**
   ```bash
   cd frontend
   npm install
   npm run dev                           # Start on http://localhost:5173
   ```

3. **Access Application:**
   - Open `http://localhost:5173` in browser
   - Click **✨ Demo Login** to test without OAuth
   - Or click **Continue with Google/GitHub** if credentials are configured
   - Create lists and tasks
   - Check WebSocket notifications

4. **View Database (Optional Terminal 3):**
   ```bash
   cd backend
   npx prisma studio   # Opens UI at http://localhost:5555
   ```

## Known Limitations (MVP)

- OAuth flows work with real providers OR demo mode (see Backend Setup for config)
- No real user data persistence across deployments (SQLite local only)
- WebSocket notifications sent to all connected clients (no per-user filtering on server)
- No task history or audit log
- No collaboration/sharing features
- No mobile app (responsive web only)

---

## OAuth Configuration

### Demo Mode (MVP Testing - Default)

Leave OAuth credentials empty in `backend/.env` and `frontend/.env`:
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
- Multiple users can test by clicking **Continue with Google** repeatedly (shows account selector with `prompt=select_account`)

### Real OAuth (Production)

To enable real OAuth with live providers:

1. **Create Google OAuth App:**
   - Go to [Google Cloud Console](https://console.cloud.google.com/)
   - Create a new project
   - Enable Google+ API
   - Go to **APIs & Services → Credentials**
   - Click **+ Create Credentials → OAuth 2.0 Client ID → Web application**
   - Add Authorized Redirect URIs:
     - `http://localhost:3003/auth/google/callback`
   - Copy **Client ID** and **Client Secret**

2. **Create GitHub OAuth App:**
   - Go to [GitHub Developer Settings](https://github.com/settings/developers)
   - Click **New OAuth App**
   - Set Authorization callback URL: `http://localhost:3003/auth/github/callback`
   - Copy **Client ID** and **Client Secret**

3. **Add to `backend/.env`:**
   ```env
   GOOGLE_CLIENT_ID=<your_google_client_id>
   GOOGLE_CLIENT_SECRET=<your_google_client_secret>
   GITHUB_CLIENT_ID=<your_github_client_id>
   GITHUB_CLIENT_SECRET=<your_github_client_secret>
   ```

4. **Add to `frontend/.env`:**
   ```env
   VITE_GOOGLE_CLIENT_ID=<your_google_client_id>
   VITE_GITHUB_CLIENT_ID=<your_github_client_id>
   ```

5. **Restart both servers:**
   - Stop backend and frontend
   - Restart them (they reload `.env`)
   - OAuth automatically switches to real providers

**Note:** 
- Backend reads `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` from `backend/.env`
- Frontend reads `VITE_GOOGLE_CLIENT_ID` and `VITE_GITHUB_CLIENT_ID` from `frontend/.env`
- Both must have matching Client IDs to work correctly
- Backend handles OAuth token exchange; frontend handles user redirect flow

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
npx prisma generate
npx prisma migrate dev
```

### "WebSocket connection failed"
- Ensure backend is running on port 3003: `http://localhost:3003` should respond
- Check `frontend/.env` exists with correct `VITE_WS_URL=ws://localhost:3003/ws`
- Verify `.env` was created before starting dev server (Vite reads it at startup)
- Verify token is set in localStorage (should appear after login)
- Check browser DevTools Network tab for WebSocket handshake

### "Demo Login shows 'Authenticating...' forever"
- Check both `.env` files exist:
  - `backend/.env` (with OAuth config)
  - `frontend/.env` (with API URLs)
- Verify backend is running: `http://localhost:3003` should respond
- Check browser DevTools Console for errors
- Hard refresh browser with `Ctrl+Shift+R` to clear cached code
- Clear localStorage and login again

### "OAuth says 'Token from Google is invalid' or similar"
- Check that `backend/.env` has non-empty `GOOGLE_CLIENT_SECRET` and `GITHUB_CLIENT_SECRET`
- Verify credentials match your OAuth app settings
- Backend must be restarted for `.env` changes to take effect

### "Port already in use (3003 or 5173)"
```bash
# Find and kill process using port
netstat -ano | findstr :3003              # Find PID on port 3003
taskkill /PID <pid_number> /F             # Kill specific process

# Or change port in backend/.env
PORT=3004
```

### "Database error: Unable to open database file"
- Check that `backend/prisma/dev.db` exists
- If missing, run: `npx prisma migrate dev --name init`
- Ensure you have write permissions in `backend/prisma/` directory

### "Frontend not connecting to backend"
- Verify `frontend/.env` has `VITE_API_URL=http://localhost:3003`
- Verify backend is running on port 3003
- Check CORS is not blocking requests (Express has CORS enabled by default)

---

## License

MIT

---

**Last Updated:** 2026-12-08  
**Version:** 1.0.0 MVP (OAuth Implemented)
