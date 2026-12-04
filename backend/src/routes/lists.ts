import express from 'express';
import { prisma } from '../index';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const router = express.Router();

// Get all lists for user
router.get('/', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const lists = await prisma.list.findMany({
      where: { userId: req.userId },
      include: { _count: { select: { tasks: true } } },
    });
    res.json(lists);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch lists' });
  }
});

// Create list
router.post('/', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { title } = req.body;
    if (!title) return res.status(400).json({ error: 'Title is required' });

    const list = await prisma.list.create({
      data: { userId: req.userId!, title },
    });
    res.status(201).json(list);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create list' });
  }
});

// Get list (verify ownership)
router.get('/:id', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const list = await prisma.list.findUnique({ where: { id: req.params.id as string } });
    if (!list || list.userId !== req.userId) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch list' });
  }
});

// Update list
router.patch('/:id', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const list = await prisma.list.findUnique({ where: { id: req.params.id as string } });
    if (!list || list.userId !== req.userId) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const updated = await prisma.list.update({
      where: { id: req.params.id as string },
      data: { title: req.body.title || list.title },
    });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update list' });
  }
});

// Delete list (cascade delete tasks)
router.delete('/:id', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const list = await prisma.list.findUnique({ where: { id: req.params.id as string } });
    if (!list || list.userId !== req.userId) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    await prisma.list.delete({ where: { id: req.params.id as string } });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete list' });
  }
});

export default router;
