import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { isTokenBlacklisted } from '../utils/redis';
import { JwtPayload } from '@ecommerce/shared-types';

export const authenticate = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader?.startsWith('Bearer ')) {
            return res.status(401).json({ success: false, error: 'No token provided' });
        }

        const token = authHeader.split(' ')[1];

        const blacklisted = await isTokenBlacklisted(token);
        if (blacklisted) {
            return res.status(401).json({ success: false, error: 'Token has been revoked' });
        }

        const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET || 'access-secret') as JwtPayload;
        (req as any).user = decoded;
        next();
    } catch {
        return res.status(401).json({ success: false, error: 'Invalid token' });
    }
};

export const requireRole = (...roles: string[]) => {
    return (req: Request, res: Response, next: NextFunction) => {
        const user = (req as any).user as JwtPayload;
        if (!user || !roles.includes(user.role)) {
            return res.status(403).json({ success: false, error: 'Insufficient permissions' });
        }
        next();
    };
};
