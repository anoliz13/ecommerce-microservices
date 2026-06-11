import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import prisma from '../utils/prisma';
import { getRedis } from '../utils/redis';
import { authenticate, requireRole } from '../middleware/auth';
import { validate, sendSuccess, NotFoundError } from '@ecommerce/shared-utils';
import { v4 as uuidv4 } from 'uuid';
import multer from 'multer';
import { uploadFile } from '../utils/minio';

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

const productSchema = z.object({
    name: z.string().min(1).max(255),
    description: z.string().optional(),
    price: z.number().positive(),
    compareAtPrice: z.number().positive().optional(),
    sku: z.string().min(1),
    stock: z.number().int().min(0).optional(),
    weight: z.number().positive().optional(),
    width: z.number().positive().optional(),
    height: z.number().positive().optional(),
    length: z.number().positive().optional(),
    categoryId: z.string().uuid().optional(),
    tags: z.array(z.string()).optional(),
});

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { search, categoryId, minPrice, maxPrice, sort, page: p, limit: l } = req.query;
        const page = parseInt(p as string) || 1;
        const limit = Math.min(parseInt(l as string) || 20, 100);
        const skip = (page - 1) * limit;

        const where: any = { isActive: true };
        if (search) where.OR = [
            { name: { contains: search as string, mode: 'insensitive' } },
            { description: { contains: search as string, mode: 'insensitive' } },
        ];
        if (categoryId) where.categoryId = categoryId as string;
        if (minPrice || maxPrice) {
            where.price = {};
            if (minPrice) where.price.gte = parseFloat(minPrice as string);
            if (maxPrice) where.price.lte = parseFloat(maxPrice as string);
        }

        let orderBy: any = { createdAt: 'desc' };
        if (sort === 'price_asc') orderBy = { price: 'asc' };
        else if (sort === 'price_desc') orderBy = { price: 'desc' };
        else if (sort === 'name') orderBy = { name: 'asc' };
        else if (sort === 'newest') orderBy = { createdAt: 'desc' };

        const [products, total] = await Promise.all([
            prisma.product.findMany({ where, include: { images: { orderBy: { sortOrder: 'asc' } }, category: true, tags: { include: { tag: true } } }, skip, take: limit, orderBy }),
            prisma.product.count({ where }),
        ]);

        sendSuccess(res, products, undefined, { page, limit, total, totalPages: Math.ceil(total / limit) });
    } catch (err) { next(err); }
});

router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const product = await prisma.product.findUnique({
            where: { id: req.params.id },
            include: { images: { orderBy: { sortOrder: 'asc' } }, category: true, tags: { include: { tag: true } }, reviews: { orderBy: { createdAt: 'desc' } } },
        });
        if (!product) return next(new NotFoundError('Product'));
        sendSuccess(res, product);
    } catch (err) { next(err); }
});

router.post('/', authenticate, requireRole('admin', 'seller'), validate(productSchema), async (req: Request, res: Response, next: NextFunction) => {
    try {
        const slug = req.body.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') + '-' + uuidv4().slice(0, 8);
        const data = { ...req.body, slug, price: req.body.price, sellerId: (req as any).user.userId };
        if (data.compareAtPrice) data.compareAtPrice = data.compareAtPrice;

        const { tags, ...productData } = data;
        const product = await prisma.product.create({
            data: {
                ...productData,
                tags: tags ? { create: tags.map((name: string) => ({ tag: { connectOrCreate: { where: { name }, create: { name, slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-') } } } })) } : undefined,
            },
            include: { images: true, tags: { include: { tag: true } } },
        });

        const r = getRedis();
        await r.publish('product:events', JSON.stringify({ productId: product.id, sku: product.sku, action: 'created', timestamp: new Date().toISOString() }));

        sendSuccess(res, product, 'Product created', undefined, 201);
    } catch (err) { next(err); }
});

router.put('/:id', authenticate, requireRole('admin', 'seller'), async (req: Request, res: Response, next: NextFunction) => {
    try {
        const product = await prisma.product.findUnique({ where: { id: req.params.id } });
        if (!product) return next(new NotFoundError('Product'));
        const updated = await prisma.product.update({ where: { id: req.params.id }, data: req.body, include: { images: true, tags: { include: { tag: true } } } });
        const r = getRedis();
        await r.publish('product:events', JSON.stringify({ productId: updated.id, sku: updated.sku, action: 'updated', timestamp: new Date().toISOString() }));
        sendSuccess(res, updated, 'Product updated');
    } catch (err) { next(err); }
});

router.post('/:id/images', authenticate, requireRole('admin', 'seller'), upload.array('images', 10), async (req: Request, res: Response, next: NextFunction) => {
    try {
        const product = await prisma.product.findUnique({ where: { id: req.params.id } });
        if (!product) return next(new NotFoundError('Product'));
        const files = req.files as Express.Multer.File[];
        const images = [];
        for (let i = 0; i < files.length; i++) {
            const ext = files[i].originalname.split('.').pop();
            const key = `products/${req.params.id}/${uuidv4()}.${ext}`;
            const result = await uploadFile(key, files[i].buffer, files[i].mimetype);
            images.push({ productId: req.params.id, url: result.url, sortOrder: i });
        }
        await prisma.productImage.createMany({ data: images });
        sendSuccess(res, images, 'Images uploaded');
    } catch (err) { next(err); }
});

router.delete('/:id', authenticate, requireRole('admin', 'seller'), async (req: Request, res: Response, next: NextFunction) => {
    try {
        const product = await prisma.product.findUnique({ where: { id: req.params.id } });
        if (!product) return next(new NotFoundError('Product'));
        await prisma.product.update({ where: { id: req.params.id }, data: { isActive: false } });
        sendSuccess(res, null, 'Product deactivated');
    } catch (err) { next(err); }
});

export default router;
