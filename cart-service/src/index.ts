import express from 'express';
import cors from 'cors';
import { createLogger } from '@ecommerce/shared-utils';
import { errorHandler } from './middleware/errorHandler';
import cartRoutes from './routes/cart';
import { initRedis } from './utils/redis';

const logger = createLogger('cart-service');
const app = express();
const PORT = process.env.CART_SERVICE_PORT || 3005;

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

app.use('/api/cart', cartRoutes);

app.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'cart-service', timestamp: new Date().toISOString() });
});

app.use(errorHandler);

const start = async () => {
    await initRedis();
    app.listen(PORT, () => { logger.info(`Cart service running on port ${PORT}`); });
};
start();
export default app;
