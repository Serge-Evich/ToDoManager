"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const index_1 = require("../index");
const auth_1 = require("../middleware/auth");
const router = express_1.default.Router();
// Get tasks for a list (with filters and search)
router.get('/', auth_1.authMiddleware, async (req, res) => {
    try {
        const { listId, status, priority, dueDate, search } = req.query;
        if (!listId)
            return res.status(400).json({ error: 'listId is required' });
        // Verify list ownership
        const list = await index_1.prisma.list.findUnique({ where: { id: listId } });
        if (!list || list.userId !== req.userId) {
            return res.status(403).json({ error: 'Forbidden' });
        }
        const filters = { listId };
        if (status)
            filters.status = status;
        if (priority)
            filters.priority = priority;
        if (search) {
            filters.OR = [
                { title: { contains: search, mode: 'insensitive' } },
                { description: { contains: search, mode: 'insensitive' } },
            ];
        }
        if (dueDate) {
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            if (dueDate === 'overdue') {
                filters.dueDate = { lt: today };
                filters.status = { not: 'done' };
            }
            else if (dueDate === 'today') {
                const tomorrow = new Date(today);
                tomorrow.setDate(tomorrow.getDate() + 1);
                filters.dueDate = { gte: today, lt: tomorrow };
            }
            else if (dueDate === 'next-7-days') {
                const nextWeek = new Date(today);
                nextWeek.setDate(nextWeek.getDate() + 7);
                filters.dueDate = { gte: today, lte: nextWeek };
            }
        }
        const tasks = await index_1.prisma.task.findMany({
            where: filters,
            orderBy: { dueDate: 'asc' },
        });
        res.json(tasks);
    }
    catch (err) {
        res.status(500).json({ error: 'Failed to fetch tasks' });
    }
});
// Create task
router.post('/', auth_1.authMiddleware, async (req, res) => {
    try {
        const { listId, title, description, dueDate, priority } = req.body;
        if (!listId || !title) {
            return res.status(400).json({ error: 'listId and title are required' });
        }
        // Verify list ownership
        const list = await index_1.prisma.list.findUnique({ where: { id: listId } });
        if (!list || list.userId !== req.userId) {
            return res.status(403).json({ error: 'Forbidden' });
        }
        const task = await index_1.prisma.task.create({
            data: {
                listId,
                userId: req.userId,
                title,
                description: description || null,
                dueDate: dueDate ? new Date(dueDate) : null,
                priority: priority || 'medium',
                status: 'todo',
            },
        });
        res.status(201).json(task);
    }
    catch (err) {
        res.status(500).json({ error: 'Failed to create task' });
    }
});
// Get task
router.get('/:id', auth_1.authMiddleware, async (req, res) => {
    try {
        const task = await index_1.prisma.task.findUnique({ where: { id: req.params.id } });
        if (!task || task.userId !== req.userId) {
            return res.status(403).json({ error: 'Forbidden' });
        }
        res.json(task);
    }
    catch (err) {
        res.status(500).json({ error: 'Failed to fetch task' });
    }
});
// Update task
router.patch('/:id', auth_1.authMiddleware, async (req, res) => {
    try {
        const task = await index_1.prisma.task.findUnique({ where: { id: req.params.id } });
        if (!task || task.userId !== req.userId) {
            return res.status(403).json({ error: 'Forbidden' });
        }
        const updated = await index_1.prisma.task.update({
            where: { id: req.params.id },
            data: {
                title: req.body.title ?? task.title,
                description: req.body.description ?? task.description,
                status: req.body.status ?? task.status,
                priority: req.body.priority ?? task.priority,
                dueDate: req.body.dueDate ? new Date(req.body.dueDate) : task.dueDate,
            },
        });
        res.json(updated);
    }
    catch (err) {
        res.status(500).json({ error: 'Failed to update task' });
    }
});
// Delete task
router.delete('/:id', auth_1.authMiddleware, async (req, res) => {
    try {
        const task = await index_1.prisma.task.findUnique({ where: { id: req.params.id } });
        if (!task || task.userId !== req.userId) {
            return res.status(403).json({ error: 'Forbidden' });
        }
        await index_1.prisma.task.delete({ where: { id: req.params.id } });
        res.json({ success: true });
    }
    catch (err) {
        res.status(500).json({ error: 'Failed to delete task' });
    }
});
exports.default = router;
//# sourceMappingURL=tasks.js.map