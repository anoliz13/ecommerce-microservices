import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { createLogger } from '@ecommerce/shared-utils';
import { errorHandler } from './middleware/errorHandler';
import { setupProxies } from './proxy';
import { setupSwagger } from './swagger';

const logger = createLogger('api-gateway');
const app = express();
const PORT = process.env.API_GATEWAY_PORT || 8000;

app.use(cors({ origin: process.env.CORS_ORIGIN || '*', credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(morgan('combined'));

const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: parseInt(process.env.RATE_LIMIT_MAX || '100'),
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, error: 'Too many requests' },
});
app.use(limiter);

setupSwagger(app);

app.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'api-gateway', timestamp: new Date().toISOString() });
});

setupProxies(app);

app.get('/', (_req, res) => {
    res.json({ service: 'E-Commerce API Gateway', version: '1.0.0', docs: '/api-docs' });
});

app.use(errorHandler);

app.listen(PORT, () => {
    logger.info(`API Gateway running on port ${PORT}`);
});

export default app;
