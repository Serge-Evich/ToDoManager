"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.setupWebSocket = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const clients = new Map();
const setupWebSocket = (wss, prisma) => {
    wss.on('connection', (ws, req) => {
        const url = new URL(req.url || '', 'http://localhost');
        const token = url.searchParams.get('token');
        if (!token) {
            ws.close(1008, 'Missing token');
            return;
        }
        try {
            const decoded = jsonwebtoken_1.default.verify(token, process.env.JWT_SECRET || 'secret');
            const userId = decoded.userId;
            const clientId = `${userId}_${Date.now()}`;
            const client = {
                ws,
                userId,
                preferences: {
                    interval_ms: 30000,
                    notification_types: ['overdue', 'due_soon'],
                },
                sentNotifications: new Set(),
            };
            clients.set(clientId, client);
            console.log(`✓ WebSocket connected: ${userId}`);
            // Send initial notifications
            sendNotifications(userId, client, prisma);
            ws.on('message', async (message) => {
                try {
                    const data = JSON.parse(message);
                    if (data.type === 'subscribe') {
                        client.preferences = data.preferences || client.preferences;
                        // Clear previous interval
                        if (client.interval)
                            clearInterval(client.interval);
                        // Start periodic notifications
                        client.interval = setInterval(() => {
                            sendNotifications(userId, client, prisma);
                        }, client.preferences.interval_ms);
                        console.log(`✓ User ${userId} subscribed with preferences:`, client.preferences);
                    }
                    else if (data.type === 'ack') {
                        console.log(`✓ User ${userId} acknowledged notification: ${data.notification_id}`);
                    }
                }
                catch (err) {
                    console.error('WebSocket message error:', err);
                }
            });
            ws.on('close', () => {
                clients.delete(clientId);
                if (client.interval)
                    clearInterval(client.interval);
                console.log(`✓ WebSocket disconnected: ${userId}`);
            });
            ws.on('error', (err) => {
                console.error('WebSocket error:', err);
                if (client.interval)
                    clearInterval(client.interval);
                clients.delete(clientId);
            });
        }
        catch (err) {
            ws.close(1008, 'Invalid token');
        }
    });
};
exports.setupWebSocket = setupWebSocket;
async function sendNotifications(userId, client, prisma) {
    try {
        const notifications = [];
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
                        tasks: overdueTasks.map((t) => ({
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
                        tasks: dueSoonTasks.map((t) => ({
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
    }
    catch (err) {
        console.error('Error sending notifications:', err);
    }
}
//# sourceMappingURL=notifications.js.map