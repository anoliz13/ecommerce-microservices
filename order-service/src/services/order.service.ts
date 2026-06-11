import prisma from '../utils/prisma';
import { getRedis } from '../utils/redis';
import { AppError, NotFoundError } from '@ecommerce/shared-utils';
import { OrderStatus } from '@ecommerce/shared-types';
import { schedulePaymentTimeout, publishOrderEvent } from './queue.service';

const generateInvoiceNumber = (): string => {
    const now = new Date();
    const yymm = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
    const random = Math.random().toString(36).substring(2, 8).toUpperCase();
    return `INV-${yymm}-${random}`;
};

export const createOrder = async (userId: string, data: {
    items: { productId: string; name: string; price: number; quantity: number; imageUrl?: string }[];
    shippingAddress: any;
    shippingCost?: number;
    notes?: string;
}) => {
    const subtotal = data.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const shippingCost = data.shippingCost || 0;
    const tax = 0;
    const total = subtotal + shippingCost + tax;

    const order = await prisma.order.create({
        data: {
            invoiceNumber: generateInvoiceNumber(),
            userId,
            status: 'pending',
            subtotal,
            shippingCost,
            tax,
            total,
            shippingAddress: data.shippingAddress,
            notes: data.notes,
            items: { create: data.items.map(i => ({ productId: i.productId, name: i.name, price: i.price, quantity: i.quantity, imageUrl: i.imageUrl })) },
            history: { create: { status: 'pending', note: 'Order created' } },
        },
        include: { items: true, history: true },
    });

    await schedulePaymentTimeout(order.id);

    await publishOrderEvent({ orderId: order.id, userId, status: 'pending', total, action: 'created', timestamp: new Date().toISOString() });

    return order;
};

export const updateOrderStatus = async (orderId: string, status: OrderStatus, note?: string, actorId?: string) => {
    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order) throw new NotFoundError('Order');

    const transitions: Record<string, string[]> = {
        pending: ['confirmed', 'cancelled'],
        confirmed: ['processing', 'cancelled'],
        processing: ['shipped', 'cancelled'],
        shipped: ['delivered'],
        delivered: ['returned'],
        cancelled: [],
        returned: [],
    };

    const allowed = transitions[order.status] || [];
    if (!allowed.includes(status)) {
        throw new AppError(400, `Cannot transition from ${order.status} to ${status}`);
    }

    const updateData: any = { status };
    if (status === 'confirmed') { /* no timestamp */ }
    if (status === 'shipped') updateData.shippedAt = new Date();
    if (status === 'delivered') updateData.deliveredAt = new Date();
    if (status === 'cancelled') { updateData.cancelledAt = new Date(); updateData.cancelReason = note; }

    const updated = await prisma.order.update({
        where: { id: orderId },
        data: updateData,
        include: { items: true, history: true },
    });

    await prisma.orderHistory.create({ data: { orderId, status, note: note || `Status changed to ${status}` } });

    await publishOrderEvent({ orderId, userId: order.userId, status, total: order.total, action: status, timestamp: new Date().toISOString() });

    return updated;
};

export const confirmPayment = async (orderId: string) => {
    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order) throw new NotFoundError('Order');
    if (order.status !== 'pending') throw new AppError(400, 'Order is not pending');

    return updateOrderStatus(orderId, 'confirmed' as OrderStatus, 'Payment confirmed');
};

export const getOrdersByUser = async (userId: string, page = 1, limit = 20) => {
    const skip = (page - 1) * limit;
    const [orders, total] = await Promise.all([
        prisma.order.findMany({ where: { userId }, include: { items: true, history: { orderBy: { createdAt: 'desc' } } }, orderBy: { createdAt: 'desc' }, skip, take: limit }),
        prisma.order.count({ where: { userId } }),
    ]);
    return { orders, total, page, limit, totalPages: Math.ceil(total / limit) };
};

export const getAllOrders = async (page = 1, limit = 20, status?: string) => {
    const skip = (page - 1) * limit;
    const where: any = {};
    if (status) where.status = status;
    const [orders, total] = await Promise.all([
        prisma.order.findMany({ where, include: { items: true, history: { orderBy: { createdAt: 'desc' } } }, orderBy: { createdAt: 'desc' }, skip, take: limit }),
        prisma.order.count({ where }),
    ]);
    return { orders, total, page, limit, totalPages: Math.ceil(total / limit) };
};
