import { ZodSchema, ZodError } from 'zod';
import { Request, Response, NextFunction } from 'express';
import { ValidationError } from './errors';

export const validate = (schema: ZodSchema, source: 'body' | 'query' | 'params' = 'body') => {
    return (req: Request, _res: Response, next: NextFunction) => {
        try {
            const data = schema.parse(req[source]);
            req[source] = data;
            next();
        } catch (error) {
            if (error instanceof ZodError) {
                const details = error.errors.map((e) => ({ path: e.path.join('.'), message: e.message }));
                next(new ValidationError(details));
            }
            next(error);
        }
    };
};
