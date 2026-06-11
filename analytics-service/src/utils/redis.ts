import Redis from 'ioredis';
import { createLogger } from '@ecommerce/shared-utils';

let redis: Redis;
const logger = createLogger('analytics-service');

export const initRedis = async () => {
    redis = new Redis(process.env.REDIS_URL || 'redis://redis:6379');
    return redis;
};
export const getRedis = () => redis;

export const subscribeToEvents = () => {
    const sub = new Redis(process.env.REDIS_URL || 'redis://redis:6379');
    sub.subscribe('order:events', 'user:events');

    sub.on('message', async (channel, message) => {
        try {
            const event = JSON.parse(message);
            const { default: prisma } = await import('./prisma');

            if (channel === 'order:events' && event.action === 'created') {
                await prisma.event.create({
                    data: { userId: event.userId, type: 'order', name: 'purchase', properties: { orderId: event.orderId, total: event.total } },
                });
            }

            if (channel === 'user:events' && event.action === 'created') {
                await prisma.event.create({
                    data: { userId: event.userId, type: 'user', name: 'signup', properties: {} },
                });
            }
        } catch (err) {
            logger.error('Event processing error', err);
        }
    });
};
