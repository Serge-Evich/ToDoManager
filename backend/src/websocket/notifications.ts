import { WebSocketServer, WebSocket } from 'ws';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';
import { config } from '../config/config';

interface ClientConnection {
  ws: WebSocket;
  userId: string;
  interval?: NodeJS.Timeout;
  preferences: {
    interval_ms: number;
    notification_types: string[];
  };
  sentNotifications: Set<string>;
}

const clients = new Map<string, ClientConnection>();

export const setupWebSocket = (wss: WebSocketServer, prisma: PrismaClient) => {
  wss.on('connection', (ws: WebSocket, req) => {
    const url = new URL(req.url || '', 'http://localhost');
    const token = url.searchParams.get('token');

    if (!token) {
      ws.close(1008, 'Missing token');
      return;
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret') as { userId: string };
      const userId = decoded.userId;

      const clientId = `${userId}_${Date.now()}`;
      const client: ClientConnection = {
        ws,
        userId,
        preferences: {
          interval_ms: config.ws.notificationInterval,
          notification_types: ['overdue', 'due_soon'],
        },
        sentNotifications: new Set(),
      };

      clients.set(clientId, client);
      console.log(`✓ WebSocket connected: ${userId}`);

      // Send initial notifications
      sendNotifications(userId, client, prisma);

      ws.on('message', async (message: string) => {
        try {
          const data = JSON.parse(message);

          if (data.type === 'subscribe') {
            client.preferences = data.preferences || client.preferences;

            // Clear previous interval
            if (client.interval) clearInterval(client.interval);

            // Start periodic notifications
            client.interval = setInterval(() => {
              sendNotifications(userId, client, prisma);
            }, client.preferences.interval_ms);

            console.log(`✓ User ${userId} subscribed with preferences:`, client.preferences);
          } else if (data.type === 'ack') {
            console.log(`✓ User ${userId} acknowledged notification: ${data.notification_id}`);
          }
        } catch (err) {
          console.error('WebSocket message error:', err);
        }
      });

      ws.on('close', () => {
        clients.delete(clientId);
        if (client.interval) clearInterval(client.interval);
        console.log(`✓ WebSocket disconnected: ${userId}`);
      });

      ws.on('error', (err) => {
        console.error('WebSocket error:', err);
        if (client.interval) clearInterval(client.interval);
        clients.delete(clientId);
      });
    } catch (err) {
      ws.close(1008, 'Invalid token');
    }
  });
};

async function sendNotifications(userId: string, client: ClientConnection, prisma: PrismaClient) {
  try {
    const notifications: any[] = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Check for overdue tasks
    if (client.preferences.notification_types.includes('overdue')) {
      const overdueTasks = await prisma.task.findMany({
        where: {
          userId,
          status: { not: 'done' },
          dueDate: { lt: today },
        },
        include: { list: { select: { title: true } } },
      });

      if (overdueTasks.length > 0) {
        const notifId = `overdue_${Date.now()}`;
        if (!client.sentNotifications.has(notifId)) {
          notifications.push({
            type: 'notification',
            id: notifId,
            notification_type: 'overdue',
            tasks: overdueTasks.map((t: any) => ({
              id: t.id,
              title: t.title,
              due_date: t.dueDate?.toISOString().split('T')[0],
              list_name: t.list.title,
            })),
            timestamp: new Date().toISOString(),
          });
          client.sentNotifications.add(notifId);
        }
      }
    }

    // Check for due soon tasks (next 3 days)
    if (client.preferences.notification_types.includes('due_soon')) {
      const threeDaysAhead = new Date(today);
      threeDaysAhead.setDate(threeDaysAhead.getDate() + 3);

      const dueSoonTasks = await prisma.task.findMany({
        where: {
          userId,
          status: { not: 'done' },
          dueDate: { gte: today, lte: threeDaysAhead },
        },
        include: { list: { select: { title: true } } },
      });

      if (dueSoonTasks.length > 0) {
        const notifId = `due_soon_${Date.now()}`;
        if (!client.sentNotifications.has(notifId)) {
          notifications.push({
            type: 'notification',
            id: notifId,
            notification_type: 'due_soon',
            tasks: dueSoonTasks.map((t: any) => ({
              id: t.id,
              title: t.title,
              due_date: t.dueDate?.toISOString().split('T')[0],
              list_name: t.list.title,
            })),
            timestamp: new Date().toISOString(),
          });
          client.sentNotifications.add(notifId);
        }
      }
    }

    // Send notifications
    if (notifications.length > 0 && client.ws.readyState === 1) {
      notifications.forEach((notif) => {
        client.ws.send(JSON.stringify(notif));
      });
    }
  } catch (err) {
    console.error('Error sending notifications:', err);
  }
}
