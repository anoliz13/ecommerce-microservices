export enum UserRole {
    ADMIN = 'admin',
    SELLER = 'seller',
    CUSTOMER = 'customer',
}

export enum OrderStatus {
    PENDING = 'pending',
    CONFIRMED = 'confirmed',
    PROCESSING = 'processing',
    SHIPPED = 'shipped',
    DELIVERED = 'delivered',
    CANCELLED = 'cancelled',
    RETURNED = 'returned',
}

export interface JwtPayload {
    userId: string;
    email: string;
    role: UserRole;
}

export interface UserEvent {
    userId: string;
    email: string;
    action: 'created' | 'updated' | 'banned' | 'unbanned';
    timestamp: string;
}

export interface ProductEvent {
    productId: string;
    sku: string;
    action: 'created' | 'updated' | 'stock_changed' | 'inventory_low';
    oldStock?: number;
    newStock?: number;
    timestamp: string;
}

export interface OrderEvent {
    orderId: string;
    userId: string;
    status: OrderStatus;
    total: number;
    action: 'created' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
    timestamp: string;
}

export interface ApiResponse<T = any> {
    success: boolean;
    data?: T;
    error?: string;
    message?: string;
    meta?: {
        page?: number;
        limit?: number;
        total?: number;
        cursor?: string;
    };
}

export interface HealthCheck {
    status: 'ok' | 'error';
    service: string;
    version: string;
    uptime: number;
    timestamp: string;
    database: 'connected' | 'disconnected';
    redis: 'connected' | 'disconnected';
}
