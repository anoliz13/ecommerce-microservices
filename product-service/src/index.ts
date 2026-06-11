import express from 'express';
import cors from 'cors';
import { createLogger } from '@ecommerce/shared-utils';
import { errorHandler } from './middleware/errorHandler';
import productRoutes from './routes/products';
import categoryRoutes from './routes/categories';
import reviewRoutes from './routes/reviews';
import { initRedis } from './utils/redis';

const logger = createLogger('product-service');
const app = express();
const PORT = process.env.PRODUCT_SERVICE_PORT || 3003;

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

app.use('/api/products', productRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/products', reviewRoutes);

app.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'product-service', timestamp: new Date().toISOString() });
});

app.use(errorHandler);

const start = async () => {
    await initRedis();
    app.listen(PORT, () => { logger.info(`Product service running on port ${PORT}`); });
};
start();
export default app;
