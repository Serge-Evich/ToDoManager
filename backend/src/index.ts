import express from 'express';
import cors from 'cors';
import { WebSocketServer } from 'ws';
import { createServer } from 'http';
import dotenv from 'dotenv';
import path from 'path';
import { PrismaClient } from '@prisma/client';
import { config } from './config/config';

// Load .env from project root
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export const app = express();
export const prisma = new PrismaClient();
const PORT = config.port;

// Middleware
app.use(cors());
app.use(express.json());

// HTTP server for WebSocket
const server = createServer(app);
export const wss = new WebSocketServer({ server });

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

// Only start server if not in test environment
if (process.env.NODE_ENV !== 'test') {
  server.listen(PORT, () => {
    console.log(`✓ Server running on http://localhost:${PORT}`);
    console.log(`✓ WebSocket available at ws://localhost:${PORT}/ws`);
  });
}

export { server };
