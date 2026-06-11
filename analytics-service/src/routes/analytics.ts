import { Router, Request, Response, NextFunction } from 'express';
import prisma from '../utils/prisma';
import { authenticate, requireRole } from '../middleware/auth';
import { sendSuccess } from '@ecommerce/shared-utils';

const router = Router();

router.get('/dashboard', authenticate, requireRole('admin'), async (_req: Request, res: Response, next: NextFunction) => {
    try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const [totalOrders, totalRevenue, totalUsers, todayOrders, todayRevenue, recentEvents] = await Promise.all([
            prisma.event.count({ where: { type: 'order', name: 'purchase' } }),
            prisma.event.aggregate({
                where: { type: 'order', name: 'purchase' },
                _sum: { id: false },
            }),
            prisma.event.count({ where: { type: 'user', name: 'signup' } }),
            prisma.event.count({ where: { type: 'order', name: 'purchase', createdAt: { gte: today } } }),
            prisma.event.aggregate({
                where: { type: 'order', name: 'purchase', createdAt: { gte: today } },
                _sum: { id: false },
            }),
            prisma.event.findMany({ orderBy: { createdAt: 'desc' }, take: 20 }),
        ]);

        sendSuccess(res, {
            totalOrders,
            totalUsers,
            todayOrders,
            recentEvents,
            conversionRate: totalUsers > 0 ? ((totalOrders / totalUsers) * 100).toFixed(2) : '0',
        });
    } catch (err) { next(err); }
});

router.get('/events', authenticate, requireRole('admin'), async (req: Request, res: Response, next: NextFunction) => {
    try {
        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 50;
        const type = req.query.type as string;
        const where: any = {};
        if (type) where.type = type;
        const [events, total] = await Promise.all([
            prisma.event.findMany({ where, orderBy: { createdAt: 'desc' }, skip: (page - 1) * limit, take: limit }),
            prisma.event.count({ where }),
        ]);
        sendSuccess(res, events, undefined, { page, limit, total, totalPages: Math.ceil(total / limit) });
    } catch (err) { next(err); }
});

export default router;
