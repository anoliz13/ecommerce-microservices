import express from 'express';
import cors from 'cors';
import { createLogger } from '@ecommerce/shared-utils';
import { errorHandler } from './middleware/errorHandler';
import analyticsRoutes from './routes/analytics';
import { initRedis, subscribeToEvents } from './utils/redis';

const logger = createLogger('analytics-service');
const app = express();
const PORT = process.env.ANALYTICS_SERVICE_PORT || 3007;

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

app.use('/api/analytics', analyticsRoutes);

app.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'analytics-service', timestamp: new Date().toISOString() });
});

app.use(errorHandler);

const start = async () => {
    await initRedis();
    subscribeToEvents();
    app.listen(PORT, () => { logger.info(`Analytics service running on port ${PORT}`); });
};
start();
export default app;
