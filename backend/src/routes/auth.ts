import express from 'express';
import { prisma } from '../index';
import { generateToken, authMiddleware } from '../middleware/auth';
import axios from 'axios';

const router = express.Router();

// Mock Google OAuth callback
router.post('/google/callback', async (req, res) => {
  try {
    console.log('✓ Google callback received:', req.body);
    const { code } = req.body;
    if (!code) return res.status(400).json({ error: 'Missing code' });

    // In production, exchange code for token with Google
    // For MVP, create/update user directly
    const mockGoogleUser = {
      id: 'google_' + Math.random().toString(36).substr(2, 9),
      email: 'user@example.com',
      name: 'Test User',
      picture: 'https://via.placeholder.com/150',
    };

    let user = await prisma.user.findUnique({
      where: { providerUserId: mockGoogleUser.id },
    });

    if (!user) {
      user = await prisma.user.create({
        data: {
          provider: 'google',
          providerUserId: mockGoogleUser.id,
          email: mockGoogleUser.email,
          displayName: mockGoogleUser.name,
          avatarUrl: mockGoogleUser.picture,
        },
      });
    }

    const token = generateToken(user.id);
    res.json({
      user_id: user.id,
      auth_token: token,
      user: {
        id: user.id,
        email: user.email,
        display_name: user.displayName,
        avatar_url: user.avatarUrl,
        provider: user.provider,
      },
    });
  } catch (err) {
    console.error('Google OAuth error:', err);
    res.status(500).json({ error: 'Auth failed', details: (err as any).message });
  }
});

// Mock GitHub OAuth callback
router.post('/github/callback', async (req, res) => {
  try {
    const { code } = req.body;
    if (!code) return res.status(400).json({ error: 'Missing code' });

    const mockGithubUser = {
      id: 'github_' + Math.random().toString(36).substr(2, 9),
      login: 'testuser',
      avatar_url: 'https://via.placeholder.com/150',
    };

    let user = await prisma.user.findUnique({
      where: { providerUserId: mockGithubUser.id },
    });

    if (!user) {
      user = await prisma.user.create({
        data: {
          provider: 'github',
          providerUserId: mockGithubUser.id,
          email: mockGithubUser.login + '@github.local',
          displayName: mockGithubUser.login,
          avatarUrl: mockGithubUser.avatar_url,
        },
      });
    }

    const token = generateToken(user.id);
    res.json({
      user_id: user.id,
      auth_token: token,
      user: {
        id: user.id,
        email: user.email,
        display_name: user.displayName,
        avatar_url: user.avatarUrl,
        provider: user.provider,
      },
    });
  } catch (err) {
    res.status(500).json({ error: 'Auth failed' });
  }
});

// Logout
router.post('/logout', authMiddleware, (req, res) => {
  res.json({ success: true });
});

// Get current user
router.get('/user', authMiddleware, async (req: any, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
    });
    res.json({ user });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

export default router;
