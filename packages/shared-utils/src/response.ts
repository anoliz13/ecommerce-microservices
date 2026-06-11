import { Response } from 'express';
import { ApiResponse } from '@ecommerce/shared-types';

export const sendSuccess = <T>(res: Response, data: T, message?: string, meta?: any, statusCode = 200) => {
    const response: ApiResponse<T> = { success: true, data, message, meta };
    return res.status(statusCode).json(response);
};

export const sendError = (res: Response, statusCode: number, error: string, details?: any) => {
    const response: ApiResponse = { success: false, error, details };
    return res.status(statusCode).json(response);
};

export const sendPaginated = <T>(res: Response, data: T[], total: number, page: number, limit: number) => {
    return sendSuccess(res, data, undefined, { page, limit, total, totalPages: Math.ceil(total / limit) });
};
