import { Request, Response, NextFunction } from 'express';
import { AppError, createLogger } from '@ecommerce/shared-utils';

const logger = createLogger('api-gateway');

export const errorHandler = (err: Error, _req: Request, res: Response, _next: NextFunction) => {
    logger.error({ err }, 'Error');
    if (err instanceof AppError) {
        return res.status(err.statusCode).json({ success: false, error: err.message });
    }
    return res.status(500).json({ success: false, error: 'Internal server error' });
};
