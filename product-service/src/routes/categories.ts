import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import prisma from '../utils/prisma';
import { authenticate, requireRole } from '../middleware/auth';
import { validate, sendSuccess, NotFoundError } from '@ecommerce/shared-utils';

const router = Router();

const categorySchema = z.object({ name: z.string().min(1), description: z.string().optional(), parentId: z.string().uuid().optional(), sortOrder: z.number().int().optional() });

router.get('/', async (_req: Request, res: Response, next: NextFunction) => {
    try {
        const categories = await prisma.category.findMany({ where: { isActive: true }, include: { children: true }, orderBy: { sortOrder: 'asc' } });
        sendSuccess(res, categories);
    } catch (err) { next(err); }
});

router.post('/', authenticate, requireRole('admin'), validate(categorySchema), async (req: Request, res: Response, next: NextFunction) => {
    try {
        const slug = req.body.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
        const category = await prisma.category.create({ data: { ...req.body, slug } });
        sendSuccess(res, category, 'Category created', undefined, 201);
    } catch (err) { next(err); }
});

export default router;
