export class AppError extends Error {
    constructor(
        public statusCode: number,
        message: string,
        public code?: string,
        public details?: any,
    ) {
        super(message);
        this.name = 'AppError';
    }
}

export class NotFoundError extends AppError {
    constructor(resource: string) {
        super(404, `${resource} not found`, 'NOT_FOUND');
    }
}

export class UnauthorizedError extends AppError {
    constructor(message = 'Unauthorized') {
        super(401, message, 'UNAUTHORIZED');
    }
}

export class ForbiddenError extends AppError {
    constructor(message = 'Forbidden') {
        super(403, message, 'FORBIDDEN');
    }
}

export class ConflictError extends AppError {
    constructor(message: string) {
        super(409, message, 'CONFLICT');
    }
}

export class ValidationError extends AppError {
    constructor(details: any) {
        super(422, 'Validation failed', 'VALIDATION_ERROR', details);
    }
}
