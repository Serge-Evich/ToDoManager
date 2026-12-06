import express from 'express';
import { prisma } from '../index';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const router = express.Router();

// Get tasks for a list (with filters and search)
router.get('/', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { listId, status, priority, dueDate, search } = req.query as any;

    if (!listId) return res.status(400).json({ error: 'listId is required' });

    // Verify list ownership
    const list = await prisma.list.findUnique({ where: { id: listId as string } });
    if (!list || list.userId !== req.userId) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    // Build WHERE clause with proper AND/OR logic
    const whereConditions: any[] = [{ listId }, { userId: req.userId }];

    if (status) whereConditions.push({ status });
    if (priority) whereConditions.push({ priority });

    if (dueDate) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      if (dueDate === 'overdue') {
        whereConditions.push({ dueDate: { lt: today } });
        whereConditions.push({ status: { not: 'done' } });
      } else if (dueDate === 'today') {
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        whereConditions.push({ dueDate: { gte: today, lt: tomorrow } });
      } else if (dueDate === 'next-7-days') {
        const nextWeek = new Date(today);
        nextWeek.setDate(nextWeek.getDate() + 7);
        whereConditions.push({ dueDate: { gte: today, lte: nextWeek } });
      }
    }

    const where: any = whereConditions.length > 1
      ? { AND: whereConditions }
      : whereConditions[0];

    // Add search condition if present
    if (search) {
      const searchCondition = {
        OR: [
          { title: { contains: search as string, mode: 'insensitive' } },
          { description: { contains: search as string, mode: 'insensitive' } },
        ],
      };

      if (where.AND) {
        where.AND.push(searchCondition);
      } else {
        where.AND = [where, searchCondition];
      }
    }

    const tasks = await prisma.task.findMany({
      where,
      orderBy: { dueDate: 'asc' },
    });

    res.json(tasks);
  } catch (err) {
    console.error('Task fetch error:', err);
    res.status(500).json({ error: 'Failed to fetch tasks', details: (err as any).message });
  }
});

// Create task
router.post('/', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { listId, title, description, dueDate, priority } = req.body;

    if (!listId || !title) {
      return res.status(400).json({ error: 'listId and title are required' });
    }

    // Verify list ownership
    const list = await prisma.list.findUnique({ where: { id: listId } });
    if (!list || list.userId !== req.userId) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const task = await prisma.task.create({
      data: {
        listId,
        userId: req.userId!,
        title,
        description: description || null,
        dueDate: dueDate ? new Date(dueDate) : null,
        priority: priority || 'medium',
        status: 'todo',
      },
    });

    res.status(201).json(task);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create task' });
  }
});

// Get task
router.get('/:id', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const task = await prisma.task.findUnique({ where: { id: req.params.id as string } });
    if (!task || task.userId !== req.userId) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    res.json(task);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch task' });
  }
});

// Update task
router.patch('/:id', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const task = await prisma.task.findUnique({ where: { id: req.params.id as string } });
    if (!task || task.userId !== req.userId) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const updated = await prisma.task.update({
      where: { id: req.params.id as string },
      data: {
        title: req.body.title ?? task.title,
        description: req.body.description ?? task.description,
        status: req.body.status ?? task.status,
        priority: req.body.priority ?? task.priority,
        dueDate: req.body.dueDate ? new Date(req.body.dueDate) : task.dueDate,
      },
    });

    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update task' });
  }
});

// Delete task
router.delete('/:id', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const task = await prisma.task.findUnique({ where: { id: req.params.id as string } });
    if (!task || task.userId !== req.userId) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    await prisma.task.delete({ where: { id: req.params.id as string } });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete task' });
  }
});

export default router;
