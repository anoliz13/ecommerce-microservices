import Redis from 'ioredis';
import { Server as SocketIOServer } from 'socket.io';
import { createLogger } from '@ecommerce/shared-utils';
import { sendEmail } from './mailer';

let redis: Redis;
const logger = createLogger('notification-service');

export const initRedis = async () => {
    redis = new Redis(process.env.REDIS_URL || 'redis://redis:6379');
    return redis;
};
export const getRedis = () => redis;

export const subscribeToEvents = (io: SocketIOServer) => {
    const sub = new Redis(process.env.REDIS_URL || 'redis://redis:6379');

    sub.subscribe('user:events', 'product:events', 'order:events', (err) => {
        if (err) logger.error('Subscription error', err);
        else logger.info('Subscribed to Redis events');
    });

    sub.on('message', async (channel, message) => {
        try {
            const event = JSON.parse(message);
            logger.info({ channel, event }, 'Event received');

            if (channel === 'order:events') {
                const { default: prisma } = await import('./prisma');
                const title = getOrderNotificationTitle(event.action);
                await prisma.notification.create({
                    data: { userId: event.userId, type: 'order', title, message: `Order #${event.orderId.slice(0, 8)}`, data: event },
                });
                io.to(`user:${event.userId}`).emit('notification', { type: 'order', title, message: event.orderId });

                if (event.action === 'created') {
                    await sendEmail({ to: 'user@example.com', subject: title, text: `Your order ${event.orderId} has been created. Total: ${event.total}` });
                }
            }

            if (channel === 'product:events' && event.action === 'inventory_low') {
                logger.warn(`Low inventory: ${event.productId}`);
            }
        } catch (err) {
            logger.error('Event processing error', err);
        }
    });
};

function getOrderNotificationTitle(action: string): string {
    const titles: Record<string, string> = {
        created: 'Order Confirmed',
        confirmed: 'Payment Received',
        processing: 'Order Processing',
        shipped: 'Order Shipped',
        delivered: 'Order Delivered',
        cancelled: 'Order Cancelled',
    };
    return titles[action] || 'Order Update';
}
