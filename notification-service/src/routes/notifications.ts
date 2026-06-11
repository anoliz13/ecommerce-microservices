import { Router, Request, Response, NextFunction } from 'express';
import prisma from '../utils/prisma';
import { authenticate } from '../middleware/auth';
import { sendSuccess } from '@ecommerce/shared-utils';

const router = Router();

router.get('/', authenticate, async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId = (req as any).user.userId;
        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 20;
        const [notifications, total, unreadCount] = await Promise.all([
            prisma.notification.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, skip: (page - 1) * limit, take: limit }),
            prisma.notification.count({ where: { userId } }),
            prisma.notification.count({ where: { userId, isRead: false } }),
        ]);
        sendSuccess(res, notifications, undefined, { page, limit, total, unreadCount, totalPages: Math.ceil(total / limit) });
    } catch (err) { next(err); }
});

router.put('/:id/read', authenticate, async (req: Request, res: Response, next: NextFunction) => {
    try {
        await prisma.notification.updateMany({ where: { id: req.params.id, userId: (req as any).user.userId }, data: { isRead: true } });
        sendSuccess(res, null, 'Marked as read');
    } catch (err) { next(err); }
});

router.put('/read-all', authenticate, async (req: Request, res: Response, next: NextFunction) => {
    try {
        await prisma.notification.updateMany({ where: { userId: (req as any).user.userId, isRead: false }, data: { isRead: true } });
        sendSuccess(res, null, 'All marked as read');
    } catch (err) { next(err); }
});

export default router;
