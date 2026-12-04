"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.wss = exports.prisma = exports.app = void 0;
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const ws_1 = require("ws");
const http_1 = require("http");
const dotenv_1 = __importDefault(require("dotenv"));
const client_1 = require("@prisma/client");
dotenv_1.default.config();
const app = (0, express_1.default)();
exports.app = app;
const prisma = new client_1.PrismaClient();
exports.prisma = prisma;
const PORT = process.env.PORT || 3001;
// Middleware
app.use((0, cors_1.default)());
app.use(express_1.default.json());
// HTTP server for WebSocket
const server = (0, http_1.createServer)(app);
const wss = new ws_1.WebSocketServer({ server });
exports.wss = wss;
// Routes
app.get('/health', (req, res) => {
    res.json({ status: 'ok' });
});
// Import route handlers
const auth_1 = __importDefault(require("./routes/auth"));
const lists_1 = __importDefault(require("./routes/lists"));
const tasks_1 = __importDefault(require("./routes/tasks"));
const notifications_1 = require("./websocket/notifications");
app.use('/auth', auth_1.default);
app.use('/lists', lists_1.default);
app.use('/tasks', tasks_1.default);
// Setup WebSocket
(0, notifications_1.setupWebSocket)(wss, prisma);
// Error handler
app.use((err, req, res, next) => {
    console.error(err);
    res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
});
// Start server
server.listen(PORT, () => {
    console.log(`✓ Server running on http://localhost:${PORT}`);
    console.log(`✓ WebSocket available at ws://localhost:${PORT}/ws`);
});
//# sourceMappingURL=index.js.map