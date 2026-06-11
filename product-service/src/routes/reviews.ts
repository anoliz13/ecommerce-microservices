import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import prisma from '../utils/prisma';
import { authenticate } from '../middleware/auth';
import { validate, sendSuccess } from '@ecommerce/shared-utils';

const router = Router();

const reviewSchema = z.object({ rating: z.number().int().min(1).max(5), comment: z.string().optional() });

router.post('/:productId/reviews', authenticate, validate(reviewSchema), async (req: Request, res: Response, next: NextFunction) => {
    try {
        const review = await prisma.review.create({
            data: { productId: req.params.productId, userId: (req as any).user.userId, ...req.body },
        });
        sendSuccess(res, review, 'Review added', undefined, 201);
    } catch (err) { next(err); }
});

router.get('/:productId/reviews', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 10;
        const [reviews, total] = await Promise.all([
            prisma.review.findMany({ where: { productId: req.params.productId }, orderBy: { createdAt: 'desc' }, skip: (page - 1) * limit, take: limit }),
            prisma.review.count({ where: { productId: req.params.productId } }),
        ]);
        const avg = await prisma.review.aggregate({ where: { productId: req.params.productId }, _avg: { rating: true } });
        sendSuccess(res, reviews, undefined, { page, limit, total, avgRating: avg._avg.rating || 0 });
    } catch (err) { next(err); }
});

export default router;
