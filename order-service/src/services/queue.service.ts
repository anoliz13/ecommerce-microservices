import { Queue, Worker } from 'bullmq';
import { getRedis } from '../utils/redis';
import { createLogger } from '@ecommerce/shared-utils';

const logger = createLogger('order-service');

let paymentTimeoutQueue: Queue;
let orderEventsQueue: Queue;

export const setupBullMQ = () => {
    const connection = { host: process.env.REDIS_HOST || 'redis', port: 6379 };

    paymentTimeoutQueue = new Queue('payment-timeout', { connection });
    orderEventsQueue = new Queue('order-events', { connection });

    new Worker('payment-timeout', async (job) => {
        const { orderId } = job.data;
        logger.info(`Payment timeout for order ${orderId}`);
        const prisma = (await import('../utils/prisma')).default;
        const order = await prisma.order.findUnique({ where: { id: orderId } });
        if (order && order.status === 'pending') {
            await prisma.order.update({ where: { id: orderId }, data: { status: 'cancelled', cancelledAt: new Date(), cancelReason: 'Payment timeout' } });
            await prisma.orderHistory.create({ data: { orderId, status: 'cancelled', note: 'Auto-cancelled due to payment timeout' } });
            const r = getRedis();
            await r.publish('order:events', JSON.stringify({ orderId, userId: order.userId, status: 'cancelled', total: order.total, action: 'cancelled', timestamp: new Date().toISOString() }));
        }
    }, { connection });

    logger.info('BullMQ queues initialized');
};

export const schedulePaymentTimeout = async (orderId: string, delayMs: number = 24 * 60 * 60 * 1000) => {
    await paymentTimeoutQueue.add('payment-timeout', { orderId }, { delay: delayMs });
};

export const publishOrderEvent = async (event: any) => {
    const r = getRedis();
    await r.publish('order:events', JSON.stringify(event));
};
