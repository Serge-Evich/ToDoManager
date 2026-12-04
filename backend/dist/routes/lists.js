"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const index_1 = require("../index");
const auth_1 = require("../middleware/auth");
const router = express_1.default.Router();
// Get all lists for user
router.get('/', auth_1.authMiddleware, async (req, res) => {
    try {
        const lists = await index_1.prisma.list.findMany({
            where: { userId: req.userId },
            include: { _count: { select: { tasks: true } } },
        });
        res.json(lists);
    }
    catch (err) {
        res.status(500).json({ error: 'Failed to fetch lists' });
    }
});
// Create list
router.post('/', auth_1.authMiddleware, async (req, res) => {
    try {
        const { title } = req.body;
        if (!title)
            return res.status(400).json({ error: 'Title is required' });
        const list = await index_1.prisma.list.create({
            data: { userId: req.userId, title },
        });
        res.status(201).json(list);
    }
    catch (err) {
        res.status(500).json({ error: 'Failed to create list' });
    }
});
// Get list (verify ownership)
router.get('/:id', auth_1.authMiddleware, async (req, res) => {
    try {
        const list = await index_1.prisma.list.findUnique({ where: { id: req.params.id } });
        if (!list || list.userId !== req.userId) {
            return res.status(403).json({ error: 'Forbidden' });
        }
        res.json(list);
    }
    catch (err) {
        res.status(500).json({ error: 'Failed to fetch list' });
    }
});
// Update list
router.patch('/:id', auth_1.authMiddleware, async (req, res) => {
    try {
        const list = await index_1.prisma.list.findUnique({ where: { id: req.params.id } });
        if (!list || list.userId !== req.userId) {
            return res.status(403).json({ error: 'Forbidden' });
        }
        const updated = await index_1.prisma.list.update({
            where: { id: req.params.id },
            data: { title: req.body.title || list.title },
        });
        res.json(updated);
    }
    catch (err) {
        res.status(500).json({ error: 'Failed to update list' });
    }
});
// Delete list (cascade delete tasks)
router.delete('/:id', auth_1.authMiddleware, async (req, res) => {
    try {
        const list = await index_1.prisma.list.findUnique({ where: { id: req.params.id } });
        if (!list || list.userId !== req.userId) {
            return res.status(403).json({ error: 'Forbidden' });
        }
        await index_1.prisma.list.delete({ where: { id: req.params.id } });
        res.json({ success: true });
    }
    catch (err) {
        res.status(500).json({ error: 'Failed to delete list' });
    }
});
exports.default = router;
//# sourceMappingURL=lists.js.map