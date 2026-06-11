import express from 'express';
import cors from 'cors';
import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { createLogger } from '@ecommerce/shared-utils';
import { errorHandler } from './middleware/errorHandler';
import notificationRoutes from './routes/notifications';
import { initRedis, subscribeToEvents } from './utils/redis';
import jwt from 'jsonwebtoken';

const logger = createLogger('notification-service');
const app = express();
const server = http.createServer(app);
const PORT = process.env.NOTIFICATION_SERVICE_PORT || 3006;

const io = new SocketIOServer(server, {
    cors: { origin: '*', credentials: true },
});

io.use((socket, next) => {
    try {
        const token = socket.handshake.auth.token || socket.handshake.query.token;
        if (!token) return next(new Error('No token'));
        const decoded = jwt.verify(token as string, process.env.JWT_ACCESS_SECRET || 'access-secret') as any;
        (socket as any).userId = decoded.userId;
        next();
    } catch { next(new Error('Invalid token')); }
});

io.on('connection', (socket) => {
    const userId = (socket as any).userId;
    socket.join(`user:${userId}`);
    logger.info(`User ${userId} connected to notifications`);
    socket.on('disconnect', () => logger.info(`User ${userId} disconnected`));
});

app.set('io', io);
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

app.use('/api/notifications', notificationRoutes);

app.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'notification-service', timestamp: new Date().toISOString() });
});

app.use(errorHandler);

const start = async () => {
    await initRedis();
    subscribeToEvents(io);
    server.listen(PORT, () => { logger.info(`Notification service running on port ${PORT}`); });
};
start();
export { io };
