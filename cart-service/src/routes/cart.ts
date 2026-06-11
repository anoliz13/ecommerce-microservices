import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import prisma from '../utils/prisma';
import { authenticate } from '../middleware/auth';
import { validate, sendSuccess } from '@ecommerce/shared-utils';
import { getRedis } from '../utils/redis';

const router = Router();

const addItemSchema = z.object({
    productId: z.string().uuid(),
    name: z.string().min(1),
    price: z.number().positive(),
    quantity: z.number().int().min(1).max(999),
    imageUrl: z.string().optional(),
});

router.get('/', authenticate, async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId = (req as any).user.userId;
        let cart = await prisma.cart.findUnique({ where: { userId }, include: { items: true } });
        if (!cart) {
            cart = await prisma.cart.create({ data: { userId }, include: { items: true } });
        }
        sendSuccess(res, cart);
    } catch (err) { next(err); }
});

router.post('/items', authenticate, validate(addItemSchema), async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId = (req as any).user.userId;
        let cart = await prisma.cart.findUnique({ where: { userId } });
        if (!cart) cart = await prisma.cart.create({ data: { userId } });

        const existing = await prisma.cartItem.findUnique({
            where: { cartId_productId: { cartId: cart.id, productId: req.body.productId } },
        });

        if (existing) {
            await prisma.cartItem.update({
                where: { id: existing.id },
                data: { quantity: existing.quantity + req.body.quantity },
            });
        } else {
            await prisma.cartItem.create({ data: { cartId: cart.id, ...req.body } });
        }

        cart = await prisma.cart.findUnique({ where: { userId }, include: { items: true } });
        sendSuccess(res, cart, 'Item added to cart');
    } catch (err) { next(err); }
});

router.put('/items/:itemId', authenticate, async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId = (req as any).user.userId;
        const cart = await prisma.cart.findUnique({ where: { userId } });
        if (!cart) return res.status(404).json({ success: false, error: 'Cart not found' });

        const item = await prisma.cartItem.findFirst({ where: { id: req.params.itemId, cartId: cart.id } });
        if (!item) return res.status(404).json({ success: false, error: 'Item not found' });

        const { quantity } = req.body;
        if (quantity < 1) {
            await prisma.cartItem.delete({ where: { id: item.id } });
        } else {
            await prisma.cartItem.update({ where: { id: item.id }, data: { quantity } });
        }

        const updated = await prisma.cart.findUnique({ where: { userId }, include: { items: true } });
        sendSuccess(res, updated, 'Cart updated');
    } catch (err) { next(err); }
});

router.delete('/items/:itemId', authenticate, async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId = (req as any).user.userId;
        const cart = await prisma.cart.findUnique({ where: { userId } });
        if (!cart) return res.status(404).json({ success: false, error: 'Cart not found' });
        await prisma.cartItem.deleteMany({ where: { id: req.params.itemId, cartId: cart.id } });
        const updated = await prisma.cart.findUnique({ where: { userId }, include: { items: true } });
        sendSuccess(res, updated, 'Item removed');
    } catch (err) { next(err); }
});

router.delete('/', authenticate, async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId = (req as any).user.userId;
        const cart = await prisma.cart.findUnique({ where: { userId } });
        if (cart) await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
        sendSuccess(res, null, 'Cart cleared');
    } catch (err) { next(err); }
});

export default router;
