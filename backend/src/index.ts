import express from 'express';
import cors from 'cors';
import { WebSocketServer } from 'ws';
import { createServer } from 'http';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';

dotenv.config();

const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// HTTP server for WebSocket
const server = createServer(app);
const wss = new WebSocketServer({ server });

// Routes
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Import route handlers
import authRoutes from './routes/auth';
import listRoutes from './routes/lists';
import taskRoutes from './routes/tasks';
import { setupWebSocket } from './websocket/notifications';

app.use('/auth', authRoutes);
app.use('/lists', listRoutes);
app.use('/tasks', taskRoutes);

// Setup WebSocket
setupWebSocket(wss, prisma);

// Error handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
});

// Start server
server.listen(PORT, () => {
  console.log(`✓ Server running on http://localhost:${PORT}`);
  console.log(`✓ WebSocket available at ws://localhost:${PORT}/ws`);
});

export { app, prisma, wss };
