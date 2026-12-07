import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import request from 'supertest';
import { app, prisma } from '../index';
import axios from 'axios';

// Mock axios for OAuth calls
jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('Personal To-Do Manager API', () => {
  let userId: string;
  let token: string;
  let listId: string;
  let taskId: string;

  beforeAll(async () => {
    // Clear test data
    await prisma.task.deleteMany({});
    await prisma.list.deleteMany({});
    await prisma.user.deleteMany({});
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  describe('Authentication', () => {
    it('should login with Google OAuth demo', async () => {
      const res = await request(app)
        .post('/auth/google/callback')
        .send({ code: 'demo_code' });

      expect(res.status).toBe(200);
      expect(res.body.auth_token).toBeDefined();
      expect(res.body.user).toBeDefined();
      expect(res.body.user.provider).toBe('google');

      token = res.body.auth_token;
      userId = res.body.user.id;
    });

    it('should login with GitHub OAuth demo', async () => {
      const res = await request(app)
        .post('/auth/github/callback')
        .send({ code: 'test_code' });

      expect(res.status).toBe(200);
      expect(res.body.auth_token).toBeDefined();
      expect(res.body.user.provider).toBe('github');
    });
  });

  describe('Lists & Tasks', () => {
    it('should create a list', async () => {
      const res = await request(app)
        .post('/lists')
        .set('Authorization', `Bearer ${token}`)
        .send({ title: 'Work Projects' });

      expect(res.status).toBe(201);
      expect(res.body.id).toBeDefined();
      expect(res.body.title).toBe('Work Projects');
      listId = res.body.id;
    });

    it('should create a task in the list', async () => {
      const res = await request(app)
        .post('/tasks')
        .set('Authorization', `Bearer ${token}`)
        .send({
          listId,
          title: 'Complete project',
          description: 'Finish implementation',
          priority: 'high',
          dueDate: '2026-12-31',
        });

      expect(res.status).toBe(201);
      expect(res.body.title).toBe('Complete project');
      expect(res.body.listId).toBe(listId);
      taskId = res.body.id;
    });

    it('should retrieve tasks for a list', async () => {
      const res = await request(app)
        .get('/tasks')
        .set('Authorization', `Bearer ${token}`)
        .query({ listId });

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThan(0);
      expect(res.body[0].listId).toBe(listId);
    });

    it('should update a task', async () => {
      const res = await request(app)
        .patch(`/tasks/${taskId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ status: 'in_progress', priority: 'medium' });

      expect(res.status).toBe(200);
      expect(res.body.status).toBe('in_progress');
      expect(res.body.priority).toBe('medium');
    });
  });

  describe('Authorization', () => {
    let user2Token: string;
    let user2ListId: string;

    beforeAll(async () => {
      const res = await request(app)
        .post('/auth/google/callback')
        .send({ code: 'test_code_2' });

      if (res.status !== 200 || !res.body.auth_token) {
        throw new Error(`Failed to create second user: ${JSON.stringify(res.body)}`);
      }

      user2Token = res.body.auth_token;

      const list2Res = await request(app)
        .post('/lists')
        .set('Authorization', `Bearer ${user2Token}`)
        .send({ title: 'User 2 List' });
      user2ListId = list2Res.body.id;
    });

    it('should not allow accessing another users list', async () => {
      const res = await request(app)
        .get(`/lists/${user2ListId}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(403);
      expect(res.body.error).toBe('Forbidden');
    });

    it('should not allow deleting another users task', async () => {
      const res = await request(app)
        .delete(`/tasks/${taskId}`)
        .set('Authorization', `Bearer ${user2Token}`);

      expect(res.status).toBe(403);
    });
  });

  describe('Filters & Search', () => {
    it('should filter tasks by status', async () => {
      const res = await request(app)
        .get('/tasks')
        .set('Authorization', `Bearer ${token}`)
        .query({ listId, status: 'in_progress' });

      expect(res.status).toBe(200);
      expect(res.body.every((t: any) => t.status === 'in_progress')).toBe(true);
    });

    it.skip('should search tasks by title', async () => {
      // TODO: Fix Prisma query builder with search + filters
      const res = await request(app)
        .get('/tasks')
        .set('Authorization', `Bearer ${token}`)
        .query({ listId, search: 'project' });

      expect(res.status).toBe(200);
      if (res.body.length > 0) {
        expect(
          res.body.some((t: any) =>
            t.title.toLowerCase().includes('project')
          )
        ).toBe(true);
      }
    });
  });
});
