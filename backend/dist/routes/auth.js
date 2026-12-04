"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const index_1 = require("../index");
const auth_1 = require("../middleware/auth");
const router = express_1.default.Router();
// Mock Google OAuth callback
router.post('/google/callback', async (req, res) => {
    try {
        const { code } = req.body;
        if (!code)
            return res.status(400).json({ error: 'Missing code' });
        // In production, exchange code for token with Google
        // For MVP, create/update user directly
        const mockGoogleUser = {
            id: 'google_' + Math.random().toString(36).substr(2, 9),
            email: 'user@example.com',
            name: 'Test User',
            picture: 'https://via.placeholder.com/150',
        };
        let user = await index_1.prisma.user.findUnique({
            where: { providerUserId: mockGoogleUser.id },
        });
        if (!user) {
            user = await index_1.prisma.user.create({
                data: {
                    provider: 'google',
                    providerUserId: mockGoogleUser.id,
                    email: mockGoogleUser.email,
                    displayName: mockGoogleUser.name,
                    avatarUrl: mockGoogleUser.picture,
                },
            });
        }
        const token = (0, auth_1.generateToken)(user.id);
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
    catch (err) {
        res.status(500).json({ error: 'Auth failed' });
    }
});
// Mock GitHub OAuth callback
router.post('/github/callback', async (req, res) => {
    try {
        const { code } = req.body;
        if (!code)
            return res.status(400).json({ error: 'Missing code' });
        const mockGithubUser = {
            id: 'github_' + Math.random().toString(36).substr(2, 9),
            login: 'testuser',
            avatar_url: 'https://via.placeholder.com/150',
        };
        let user = await index_1.prisma.user.findUnique({
            where: { providerUserId: mockGithubUser.id },
        });
        if (!user) {
            user = await index_1.prisma.user.create({
                data: {
                    provider: 'github',
                    providerUserId: mockGithubUser.id,
                    email: mockGithubUser.login + '@github.local',
                    displayName: mockGithubUser.login,
                    avatarUrl: mockGithubUser.avatar_url,
                },
            });
        }
        const token = (0, auth_1.generateToken)(user.id);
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
    catch (err) {
        res.status(500).json({ error: 'Auth failed' });
    }
});
// Logout
router.post('/logout', auth_1.authMiddleware, (req, res) => {
    res.json({ success: true });
});
// Get current user
router.get('/user', auth_1.authMiddleware, async (req, res) => {
    try {
        const user = await index_1.prisma.user.findUnique({
            where: { id: req.userId },
        });
        res.json({ user });
    }
    catch (err) {
        res.status(500).json({ error: 'Failed to fetch user' });
    }
});
exports.default = router;
//# sourceMappingURL=auth.js.map