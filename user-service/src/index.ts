import express from 'express';
import cors from 'cors';
import { createLogger } from '@ecommerce/shared-utils';
import { errorHandler } from './middleware/errorHandler';
import userRoutes from './routes/users';
import { initRedis } from './utils/redis';

const logger = createLogger('user-service');
const app = express();
const PORT = process.env.USER_SERVICE_PORT || 3002;

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

app.use('/api/users', userRoutes);

app.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'user-service', timestamp: new Date().toISOString() });
});

app.use(errorHandler);

const start = async () => {
    await initRedis();
    app.listen(PORT, () => { logger.info(`User service running on port ${PORT}`); });
};

start();
export default app;
