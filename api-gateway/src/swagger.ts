import { Express } from 'express';
import swaggerUi from 'swagger-ui-express';
import { createLogger } from '@ecommerce/shared-utils';

const logger = createLogger('api-gateway');

const swaggerDocument = {
    openapi: '3.0.3',
    info: {
        title: 'E-Commerce Microservices API',
        version: '1.0.0',
        description: 'Production-grade e-commerce platform built with Node.js, Express, TypeScript, and PostgreSQL.',
    },
    servers: [{ url: '/', description: 'API Gateway' }],
    components: {
        securitySchemes: {
            BearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
        },
        schemas: {
            ApiResponse: {
                type: 'object',
                properties: {
                    success: { type: 'boolean' },
                    data: { type: 'object' },
                    message: { type: 'string' },
                    pagination: {
                        type: 'object',
                        properties: {
                            page: { type: 'integer' },
                            limit: { type: 'integer' },
                            total: { type: 'integer' },
                            totalPages: { type: 'integer' },
                        },
                    },
                },
            },
        },
    },
    paths: {
        '/api/auth/register': {
            post: { tags: ['Auth'], summary: 'Register new user', security: [], requestBody: { content: { 'application/json': { schema: { type: 'object', properties: { email: { type: 'string' }, password: { type: 'string' }, name: { type: 'string' } }, required: ['email', 'password', 'name'] } } } }, responses: { '201': { description: 'User created' } } },
        },
        '/api/auth/login': {
            post: { tags: ['Auth'], summary: 'Login', security: [], requestBody: { content: { 'application/json': { schema: { type: 'object', properties: { email: { type: 'string' }, password: { type: 'string' } }, required: ['email', 'password'] } } } }, responses: { '200': { description: 'Login successful' } } },
        },
        '/api/auth/refresh': {
            post: { tags: ['Auth'], summary: 'Refresh token', security: [], requestBody: { content: { 'application/json': { schema: { type: 'object', properties: { refreshToken: { type: 'string' } }, required: ['refreshToken'] } } } }, responses: { '200': { description: 'Token refreshed' } } },
        },
        '/api/auth/logout': { post: { tags: ['Auth'], summary: 'Logout', security: [{ BearerAuth: [] }], responses: { '200': { description: 'Logged out' } } } },
        '/api/auth/google': { get: { tags: ['Auth'], summary: 'Google OAuth login', security: [], responses: { '302': { description: 'Redirect to Google' } } } },
        '/api/auth/me': { get: { tags: ['Auth'], summary: 'Get current user', security: [{ BearerAuth: [] }], responses: { '200': { description: 'Current user' } } } },
        '/api/products': {
            get: { tags: ['Products'], summary: 'List products', security: [], parameters: [{ name: 'page', in: 'query', schema: { type: 'integer' } }, { name: 'limit', in: 'query', schema: { type: 'integer' } }, { name: 'search', in: 'query', schema: { type: 'string' } }, { name: 'category', in: 'query', schema: { type: 'string' } }, { name: 'minPrice', in: 'query', schema: { type: 'number' } }, { name: 'maxPrice', in: 'query', schema: { type: 'number' } }, { name: 'sortBy', in: 'query', schema: { type: 'string' } }, { name: 'order', in: 'query', schema: { type: 'string', enum: ['asc', 'desc'] } }], responses: { '200': { description: 'Product list' } } },
            post: { tags: ['Products'], summary: 'Create product', security: [{ BearerAuth: [] }], responses: { '201': { description: 'Product created' } } },
        },
        '/api/products/{id}': {
            get: { tags: ['Products'], summary: 'Get product by ID', security: [], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'Product details' } } },
            put: { tags: ['Products'], summary: 'Update product', security: [{ BearerAuth: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'Product updated' } } },
            delete: { tags: ['Products'], summary: 'Delete product', security: [{ BearerAuth: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'Product deleted' } } },
        },
        '/api/products/{id}/reviews': {
            get: { tags: ['Products'], summary: 'Get product reviews', security: [], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'Reviews list' } } },
            post: { tags: ['Products'], summary: 'Add review', security: [{ BearerAuth: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '201': { description: 'Review added' } } },
        },
        '/api/categories': {
            get: { tags: ['Categories'], summary: 'List categories', security: [], responses: { '200': { description: 'Category list' } } },
            post: { tags: ['Categories'], summary: 'Create category', security: [{ BearerAuth: [] }], responses: { '201': { description: 'Category created' } } },
        },
        '/api/orders': {
            get: { tags: ['Orders'], summary: 'List user orders', security: [{ BearerAuth: [] }], responses: { '200': { description: 'Order list' } } },
            post: { tags: ['Orders'], summary: 'Create order', security: [{ BearerAuth: [] }], requestBody: { content: { 'application/json': { schema: { type: 'object', properties: { shippingAddressId: { type: 'string' } }, required: ['shippingAddressId'] } } } }, responses: { '201': { description: 'Order created' } } },
        },
        '/api/orders/{id}': { get: { tags: ['Orders'], summary: 'Get order details', security: [{ BearerAuth: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'Order details' } } } },
        '/api/orders/{id}/pay': { post: { tags: ['Orders'], summary: 'Confirm payment', security: [{ BearerAuth: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'Payment confirmed' } } } },
        '/api/users/profile': {
            get: { tags: ['Users'], summary: 'Get user profile', security: [{ BearerAuth: [] }], responses: { '200': { description: 'User profile' } } },
            put: { tags: ['Users'], summary: 'Update user profile', security: [{ BearerAuth: [] }], responses: { '200': { description: 'Profile updated' } } },
        },
        '/api/users/addresses': {
            get: { tags: ['Users'], summary: 'List user addresses', security: [{ BearerAuth: [] }], responses: { '200': { description: 'Address list' } } },
            post: { tags: ['Users'], summary: 'Add address', security: [{ BearerAuth: [] }], responses: { '201': { description: 'Address added' } } },
        },
        '/api/cart': {
            get: { tags: ['Cart'], summary: 'Get user cart', security: [{ BearerAuth: [] }], responses: { '200': { description: 'Cart' } } },
            post: { tags: ['Cart'], summary: 'Add item to cart', security: [{ BearerAuth: [] }], requestBody: { content: { 'application/json': { schema: { type: 'object', properties: { productId: { type: 'string' }, quantity: { type: 'integer' } }, required: ['productId', 'quantity'] } } } }, responses: { '200': { description: 'Item added' } } },
            delete: { tags: ['Cart'], summary: 'Clear cart', security: [{ BearerAuth: [] }], responses: { '200': { description: 'Cart cleared' } } },
        },
        '/api/notifications': { get: { tags: ['Notifications'], summary: 'List user notifications', security: [{ BearerAuth: [] }], parameters: [{ name: 'page', in: 'query', schema: { type: 'integer' } }, { name: 'limit', in: 'query', schema: { type: 'integer' } }], responses: { '200': { description: 'Notification list' } } } },
        '/api/analytics/dashboard': { get: { tags: ['Analytics'], summary: 'Get dashboard stats', security: [{ BearerAuth: [] }], responses: { '200': { description: 'Dashboard stats' } } } },
    },
};

export const setupSwagger = (app: Express) => {
    app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));
    logger.info('Swagger docs available at /api-docs');
};
