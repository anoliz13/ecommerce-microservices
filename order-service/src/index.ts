import express from 'express';
import cors from 'cors';
import { createLogger } from '@ecommerce/shared-utils';
import { errorHandler } from './middleware/errorHandler';
import orderRoutes from './routes/orders';
import { initRedis } from './utils/redis';
import { setupBullMQ } from './services/queue.service';

const logger = createLogger('order-service');
const app = express();
const PORT = process.env.ORDER_SERVICE_PORT || 3004;

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

app.use('/api/orders', orderRoutes);

app.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'order-service', timestamp: new Date().toISOString() });
});

app.use(errorHandler);

const start = async () => {
    await initRedis();
    setupBullMQ();
    app.listen(PORT, () => { logger.info(`Order service running on port ${PORT}`); });
};
start();
export default app;
