import { Express } from 'express';
import { createProxyMiddleware } from 'http-proxy-middleware';
import { createLogger } from '@ecommerce/shared-utils';
import { authenticate } from './middleware/auth';

const logger = createLogger('api-gateway');

interface ProxyTarget {
    path: string;
    target: string;
    auth: boolean;
}

const services: ProxyTarget[] = [
    { path: '/api/auth', target: process.env.AUTH_SERVICE_URL || 'http://auth-service:3001', auth: false },
    { path: '/api/users', target: process.env.USER_SERVICE_URL || 'http://user-service:3002', auth: true },
    { path: '/api/products', target: process.env.PRODUCT_SERVICE_URL || 'http://product-service:3003', auth: false },
    { path: '/api/orders', target: process.env.ORDER_SERVICE_URL || 'http://order-service:3004', auth: true },
    { path: '/api/cart', target: process.env.CART_SERVICE_URL || 'http://cart-service:3005', auth: true },
    { path: '/api/notifications', target: process.env.NOTIFICATION_SERVICE_URL || 'http://notification-service:3006', auth: true },
    { path: '/api/analytics', target: process.env.ANALYTICS_SERVICE_URL || 'http://analytics-service:3007', auth: true },
];

export const setupProxies = (app: Express) => {
    for (const service of services) {
        const middlewares: any[] = [];
        if (service.auth) middlewares.push(authenticate);
        middlewares.push(
            createProxyMiddleware({
                target: service.target,
                changeOrigin: true,
                pathRewrite: { [`^${service.path}`]: '/api' },
                on: {
                    proxyReq: (_proxyReq, req: any) => {
                        if (req.user) {
                            _proxyReq.setHeader('X-User-Id', req.user.userId);
                            _proxyReq.setHeader('X-User-Role', req.user.role);
                        }
                    },
                    proxyRes: (proxyRes) => {
                        delete proxyRes.headers['transfer-encoding'];
                    },
                    error: (err: any, _req, res: any) => {
                        logger.error({ err }, 'Proxy error');
                        if (res.writeHead) {
                            res.writeHead(502, { 'Content-Type': 'application/json' });
                            res.end(JSON.stringify({ success: false, error: 'Service unavailable' }));
                        }
                    },
                },
            })
        );
        app.use(service.path, ...middlewares);
        logger.info(`Proxying ${service.path} -> ${service.target}`);
    }
};
