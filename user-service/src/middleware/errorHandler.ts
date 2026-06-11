import { Request, Response, NextFunction } from 'express';
import { AppError } from '@ecommerce/shared-utils';
import { createLogger } from '@ecommerce/shared-utils';

const logger = createLogger('user-service');

export const errorHandler = (err: Error, _req: Request, res: Response, _next: NextFunction) => {
    logger.error({ err }, 'Error');
    if (err instanceof AppError) {
        return res.status(err.statusCode).json({ success: false, error: err.message, details: err.details });
    }
    return res.status(500).json({ success: false, error: 'Internal server error' });
};
