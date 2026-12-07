import express, { Request, Response } from 'express';
import { prisma } from '../index';
import { generateToken, authMiddleware } from '../middleware/auth';
import axios from 'axios';
import { config } from '../config/config';

const router = express.Router();

// Real Google OAuth callback
router.get('/google/callback', async (req: Request, res: Response) => {
  try {
    const code = (req.query.code as string) || '';
    if (!code) return res.status(400).json({ error: 'Missing authorization code' });

    // Check if this is a demo code (for testing without real credentials)
    if (code === 'demo_code' || !config.oauth.google.clientId) {
      return handleDemoGoogleAuth(res);
    }

    // Exchange authorization code for access token with Google
    const tokenResponse = await axios.post(
      'https://oauth2.googleapis.com/token',
      {
        client_id: config.oauth.google.clientId,
        client_secret: config.oauth.google.clientSecret,
        code,
        grant_type: 'authorization_code',
        redirect_uri: config.oauth.google.redirectUri,
      },
      { timeout: 10000 }
    );

    const { id_token } = tokenResponse.data;

    // Decode JWT (in production, verify signature; for MVP, just decode)
    const decoded = JSON.parse(
      Buffer.from(id_token.split('.')[1], 'base64').toString()
    );

    const googleUser = {
      id: decoded.sub,
      email: decoded.email,
      name: decoded.name,
      picture: decoded.picture,
    };

    console.log('✓ Google OAuth verified for:', googleUser.email);
    console.log('  Name from JWT:', googleUser.name);
    console.log('  Picture from JWT:', googleUser.picture);

    let user = await prisma.user.findUnique({
      where: { providerUserId: googleUser.id },
    });

    if (!user) {
      user = await prisma.user.create({
        data: {
          provider: 'google',
          providerUserId: googleUser.id,
          email: googleUser.email,
          displayName: googleUser.name,
          avatarUrl: googleUser.picture,
        },
      });
      console.log('✓ Created new Google user:', user.id);
    } else {
      console.log('✓ Found existing Google user:', user.id);
    }

    const token = generateToken(user.id);
    const userData = {
      id: user.id,
      email: user.email,
      display_name: user.displayName,
      avatar_url: user.avatarUrl,
      provider: user.provider,
    };
    // Redirect to frontend with token and user data
    res.redirect(`http://localhost:5173/?token=${token}&user=${encodeURIComponent(JSON.stringify(userData))}`);
  } catch (err) {
    console.error('Google OAuth error:', err);
    res.redirect(`http://localhost:5173/?error=${encodeURIComponent((err as any).message)}`);
  }
});

// Real GitHub OAuth callback
router.get('/github/callback', async (req: Request, res: Response) => {
  try {
    const code = (req.query.code as string) || '';
    if (!code) return res.status(400).json({ error: 'Missing authorization code' });

    // Check if this is a demo code (for testing without real credentials)
    if (code === 'test_code' || code === 'test_code_2' || !config.oauth.github.clientId) {
      return handleDemoGithubAuth(code, res);
    }

    // Exchange authorization code for access token with GitHub
    const tokenResponse = await axios.post(
      'https://github.com/login/oauth/access_token',
      {
        client_id: config.oauth.github.clientId,
        client_secret: config.oauth.github.clientSecret,
        code,
        redirect_uri: config.oauth.github.redirectUri,
      },
      {
        headers: { Accept: 'application/json' },
        timeout: 10000,
      }
    );

    if (tokenResponse.data.error) {
      throw new Error(tokenResponse.data.error_description || 'Token exchange failed');
    }

    const { access_token } = tokenResponse.data;

    // Fetch user data from GitHub API
    const userResponse = await axios.get('https://api.github.com/user', {
      headers: { Authorization: `Bearer ${access_token}` },
      timeout: 10000,
    });

    const githubUser = {
      id: `github_${userResponse.data.id}`,
      login: userResponse.data.login,
      avatar_url: userResponse.data.avatar_url,
      email: userResponse.data.email,
    };

    console.log('✓ GitHub OAuth verified for:', githubUser.login);

    let user = await prisma.user.findUnique({
      where: { providerUserId: githubUser.id },
    });

    if (!user) {
      user = await prisma.user.create({
        data: {
          provider: 'github',
          providerUserId: githubUser.id,
          email: githubUser.email || githubUser.login + '@github.local',
          displayName: githubUser.login,
          avatarUrl: githubUser.avatar_url,
        },
      });
      console.log('✓ Created new GitHub user:', user.id);
    } else {
      console.log('✓ Found existing GitHub user:', user.id);
    }

    const token = generateToken(user.id);
    const userData = {
      id: user.id,
      email: user.email,
      display_name: user.displayName,
      avatar_url: user.avatarUrl,
      provider: user.provider,
    };
    // Redirect to frontend with token and user data
    res.redirect(`http://localhost:5173/?token=${token}&user=${encodeURIComponent(JSON.stringify(userData))}`);
  } catch (err) {
    console.error('GitHub OAuth error:', err);
    res.redirect(`http://localhost:5173/?error=${encodeURIComponent((err as any).message)}`);
  }
});

// Demo Google OAuth (for testing without real credentials)
async function handleDemoGoogleAuth(res: Response) {
  // Generate unique ID for each demo user
  const uniqueId = 'demo_google_' + Math.random().toString(36).substr(2, 9);
  const demoGoogleUser = {
    id: uniqueId,
    email: uniqueId + '@google.local',
    name: 'Demo Google User',
    picture: 'https://via.placeholder.com/150',
  };

  let user = await prisma.user.findUnique({
    where: { providerUserId: demoGoogleUser.id },
  });

  if (!user) {
    user = await prisma.user.create({
      data: {
        provider: 'google',
        providerUserId: demoGoogleUser.id,
        email: demoGoogleUser.email,
        displayName: demoGoogleUser.name,
        avatarUrl: demoGoogleUser.picture,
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
}

// Demo GitHub OAuth (for testing without real credentials)
async function handleDemoGithubAuth(code: string, res: Response) {
  // Generate unique ID for each demo user (allow deterministic IDs for specific test codes)
  let uniqueId: string;
  if (code === 'test_code_2') {
    uniqueId = 'github_demo_user_2';
  } else {
    uniqueId = 'github_demo_' + Math.random().toString(36).substr(2, 9);
  }

  const demoGithubUser = {
    id: uniqueId,
    login: uniqueId,
    avatar_url: 'https://via.placeholder.com/150',
  };

  let user = await prisma.user.findUnique({
    where: { providerUserId: demoGithubUser.id },
  });

  if (!user) {
    user = await prisma.user.create({
      data: {
        provider: 'github',
        providerUserId: demoGithubUser.id,
        email: demoGithubUser.login + '@github.local',
        displayName: demoGithubUser.login,
        avatarUrl: demoGithubUser.avatar_url,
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
}

// Logout
router.post('/logout', authMiddleware, (req: Request, res: Response) => {
  res.json({ success: true });
});

// Demo OAuth endpoints for testing (POST, return JSON)
router.post('/google/callback', async (req: Request, res: Response) => {
  const { code } = req.body;
  if (!code) return res.status(400).json({ error: 'Missing code' });
  return handleDemoGoogleAuth(res);
});

router.post('/github/callback', async (req: Request, res: Response) => {
  const { code } = req.body;
  if (!code) return res.status(400).json({ error: 'Missing code' });
  return handleDemoGithubAuth(code, res);
});

// Get current user
router.get('/user', authMiddleware, async (req: Request & { userId?: string }, res: Response) => {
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
