import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { JwtPayload } from '@ecommerce/shared-types';
import { createLogger } from '@ecommerce/shared-utils';

const logger = createLogger('api-gateway');

export const authenticate = (req: Request, res: Response, next: NextFunction) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader?.startsWith('Bearer ')) {
            return res.status(401).json({ success: false, error: 'Authentication required' });
        }
        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET || 'access-secret') as JwtPayload;
        (req as any).user = decoded;
        next();
    } catch (err: any) {
        logger.warn('JWT validation failed');
        return res.status(401).json({ success: false, error: 'Invalid or expired token' });
    }
};
