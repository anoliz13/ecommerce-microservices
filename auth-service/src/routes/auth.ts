import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import * as authService from '../services/auth.service';
import { validate } from '@ecommerce/shared-utils';
import { authenticate } from '../middleware/auth';
import { sendSuccess } from '@ecommerce/shared-utils';
import passport from 'passport';
import '../utils/passport';

const router = Router();

const registerSchema = z.object({
    email: z.string().email(),
    password: z.string().min(6).max(100),
    role: z.enum(['customer', 'seller']).optional(),
});

const loginSchema = z.object({
    email: z.string().email(),
    password: z.string(),
});

router.post('/register', validate(registerSchema), async (req: Request, res: Response, next: NextFunction) => {
    try {
        const result = await authService.registerUser(req.body.email, req.body.password, req.body.role);
        sendSuccess(res, result, 'Registration successful', undefined, 201);
    } catch (err) { next(err); }
});

router.post('/login', validate(loginSchema), async (req: Request, res: Response, next: NextFunction) => {
    try {
        const result = await authService.loginUser(req.body.email, req.body.password);
        sendSuccess(res, result, 'Login successful');
    } catch (err) { next(err); }
});

router.post('/refresh', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { refreshToken } = req.body;
        if (!refreshToken) return res.status(400).json({ success: false, error: 'Refresh token required' });
        const tokens = await authService.refreshAccessToken(refreshToken);
        sendSuccess(res, tokens, 'Token refreshed');
    } catch (err) { next(err); }
});

router.post('/logout', authenticate, async (req: Request, res: Response, next: NextFunction) => {
    try {
        const authHeader = req.headers.authorization;
        const token = authHeader?.split(' ')[1] || '';
        const { refreshToken } = req.body;
        await authService.logoutUser((req as any).user.userId, token, refreshToken || '');
        sendSuccess(res, null, 'Logged out successfully');
    } catch (err) { next(err); }
});

router.get('/me', authenticate, (req: Request, res: Response) => {
    sendSuccess(res, (req as any).user);
});

router.get('/google', passport.authenticate('google', { scope: ['profile', 'email'], session: false }));

router.get('/google/callback',
    passport.authenticate('google', { session: false, failureRedirect: '/api/auth/login' }),
    (req: Request, res: Response) => {
        const result = (req as any).authInfo;
        res.redirect(`${process.env.GATEWAY_URL || 'http://localhost:3000'}/auth/callback?token=${result.accessToken}&refresh=${result.refreshToken}`);
    }
);

export default router;
