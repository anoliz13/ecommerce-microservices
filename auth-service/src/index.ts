import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { createLogger } from '@ecommerce/shared-utils';
import { errorHandler } from './middleware/errorHandler';
import authRoutes from './routes/auth';
import { initRedis } from './utils/redis';

const logger = createLogger('auth-service');
const app = express();
const PORT = process.env.AUTH_SERVICE_PORT || 3001;

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(cookieParser());

app.use('/api/auth', authRoutes);

app.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'auth-service', timestamp: new Date().toISOString() });
});

app.use(errorHandler);

const start = async () => {
    await initRedis();
    app.listen(PORT, () => {
        logger.info(`Auth service running on port ${PORT}`);
    });
};

start();

export default app;
