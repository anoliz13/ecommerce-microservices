import { Request, Response, NextFunction } from 'express';
import prisma from '../utils/prisma';
import { getRedis } from '../utils/redis';
import { uploadFile } from '../utils/minio';
import { sendSuccess } from '@ecommerce/shared-utils';
import { NotFoundError } from '@ecommerce/shared-utils';
import { v4 as uuidv4 } from 'uuid';

export const getProfile = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId = (req as any).user.userId;
        let profile = await prisma.userProfile.findUnique({
            where: { userId },
            include: { addresses: true },
        });
        if (!profile) {
            profile = await prisma.userProfile.create({ data: { userId }, include: { addresses: true } });
        }
        sendSuccess(res, profile);
    } catch (err) { next(err); }
};

export const updateProfile = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId = (req as any).user.userId;
        const { displayName, phone, bio } = req.body;
        const profile = await prisma.userProfile.upsert({
            where: { userId },
            update: { displayName, phone, bio },
            create: { userId, displayName, phone, bio },
        });
        const r = getRedis();
        await r.publish('user:events', JSON.stringify({ userId, action: 'updated', timestamp: new Date().toISOString() }));
        sendSuccess(res, profile);
    } catch (err) { next(err); }
};

export const uploadAvatar = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId = (req as any).user.userId;
        if (!req.file) return res.status(400).json({ success: false, error: 'No file uploaded' });
        const ext = req.file.originalname.split('.').pop();
        const key = `avatars/${userId}/${uuidv4()}.${ext}`;
        const result = await uploadFile(key, req.file.buffer, req.file.mimetype);
        const profile = await prisma.userProfile.upsert({
            where: { userId },
            update: { avatarUrl: result.url },
            create: { userId, avatarUrl: result.url },
        });
        sendSuccess(res, profile);
    } catch (err) { next(err); }
};

export const addAddress = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId = (req as any).user.userId;
        await prisma.userProfile.upsert({ where: { userId }, update: {}, create: { userId } });
        const data = { userId, ...req.body };
        if (data.isDefault) {
            await prisma.address.updateMany({ where: { userId }, data: { isDefault: false } });
        }
        const address = await prisma.address.create({ data });
        sendSuccess(res, address, 'Address added', undefined, 201);
    } catch (err) { next(err); }
};

export const updateAddress = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId = (req as any).user.userId;
        const address = await prisma.address.findFirst({ where: { id: req.params.id, userId } });
        if (!address) return next(new NotFoundError('Address'));
        if (req.body.isDefault) {
            await prisma.address.updateMany({ where: { userId }, data: { isDefault: false } });
        }
        const updated = await prisma.address.update({ where: { id: req.params.id }, data: req.body });
        sendSuccess(res, updated, 'Address updated');
    } catch (err) { next(err); }
};

export const deleteAddress = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId = (req as any).user.userId;
        const address = await prisma.address.findFirst({ where: { id: req.params.id, userId } });
        if (!address) return next(new NotFoundError('Address'));
        await prisma.address.delete({ where: { id: req.params.id } });
        sendSuccess(res, null, 'Address deleted');
    } catch (err) { next(err); }
};

export const listUsers = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 20;
        const skip = (page - 1) * limit;
        const [users, total] = await Promise.all([
            prisma.userProfile.findMany({ skip, take: limit, include: { addresses: true }, orderBy: { createdAt: 'desc' } }),
            prisma.userProfile.count(),
        ]);
        sendSuccess(res, users, undefined, { page, limit, total, totalPages: Math.ceil(total / limit) });
    } catch (err) { next(err); }
};
