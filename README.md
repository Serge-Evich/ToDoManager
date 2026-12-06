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

### Backend Setup

```bash
cd backend
npm install
```

**Create `.env` file (not tracked in git):**

Create `backend/.env` file with the following content:
```
DATABASE_URL="file:./dev.db"
JWT_SECRET="your-secret-key-change-in-production"
NODE_ENV="development"
PORT=3003

# Optional: OAuth credentials (not required for Demo Login)
GOOGLE_CLIENT_ID=""
GOOGLE_CLIENT_SECRET=""
GITHUB_CLIENT_ID=""
GITHUB_CLIENT_SECRET=""

WS_NOTIFICATION_INTERVAL=30000
```

**Note:** The `.env` file is **not** included in the repository. You **must create it locally** with the values above. For MVP testing, leave OAuth credentials empty and use the **Demo Login** button in the app instead.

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

- OAuth flows are mocked - use **Demo Login** button for testing
- No real user data persistence across deployments (SQLite local only)
- WebSocket notifications sent to all connected clients (no per-user filtering on server)
- No task history or audit log
- No collaboration/sharing features
- No mobile app (responsive web only)

---

## Production Checklist

Before deploying to production:

- [ ] Replace mock OAuth with real provider flows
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
