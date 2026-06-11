import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import * as orderService from '../services/order.service';
import { authenticate, requireRole } from '../middleware/auth';
import { validate, sendSuccess } from '@ecommerce/shared-utils';

const router = Router();

const createOrderSchema = z.object({
    items: z.array(z.object({
        productId: z.string().uuid(),
        name: z.string().min(1),
        price: z.number().positive(),
        quantity: z.number().int().min(1),
        imageUrl: z.string().optional(),
    })).min(1),
    shippingAddress: z.any(),
    shippingCost: z.number().optional(),
    notes: z.string().optional(),
});

router.post('/', authenticate, validate(createOrderSchema), async (req: Request, res: Response, next: NextFunction) => {
    try {
        const order = await orderService.createOrder((req as any).user.userId, req.body);
        sendSuccess(res, order, 'Order created', undefined, 201);
    } catch (err) { next(err); }
});

router.get('/my-orders', authenticate, async (req: Request, res: Response, next: NextFunction) => {
    try {
        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 20;
        const result = await orderService.getOrdersByUser((req as any).user.userId, page, limit);
        sendSuccess(res, result.orders, undefined, { page, limit, total: result.total, totalPages: result.totalPages });
    } catch (err) { next(err); }
});

router.post('/:id/pay', authenticate, async (req: Request, res: Response, next: NextFunction) => {
    try {
        const order = await orderService.confirmPayment(req.params.id);
        sendSuccess(res, order, 'Payment confirmed');
    } catch (err) { next(err); }
});

router.put('/:id/status', authenticate, requireRole('admin'), async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { status, note } = req.body;
        const order = await orderService.updateOrderStatus(req.params.id, status, note, (req as any).user.userId);
        sendSuccess(res, order, `Order ${status}`);
    } catch (err) { next(err); }
});

router.get('/', authenticate, requireRole('admin'), async (req: Request, res: Response, next: NextFunction) => {
    try {
        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 20;
        const result = await orderService.getAllOrders(page, limit, req.query.status as string);
        sendSuccess(res, result.orders, undefined, { page, limit, total: result.total, totalPages: result.totalPages });
    } catch (err) { next(err); }
});

router.get('/:id', authenticate, async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { default: prisma } = await import('../utils/prisma');
        const order = await prisma.order.findUnique({
            where: { id: req.params.id },
            include: { items: true, history: { orderBy: { createdAt: 'desc' } } },
        });
        if (!order) return res.status(404).json({ success: false, error: 'Order not found' });
        const user = (req as any).user;
        if (user.role !== 'admin' && order.userId !== user.userId) {
            return res.status(403).json({ success: false, error: 'Forbidden' });
        }
        sendSuccess(res, order);
    } catch (err) { next(err); }
});

export default router;
