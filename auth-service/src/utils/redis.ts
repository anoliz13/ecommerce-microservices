import Redis from 'ioredis';

let redis: Redis;

export const initRedis = async () => {
    redis = new Redis(process.env.REDIS_URL || 'redis://redis:6379');
    return redis;
};

export const getRedis = () => {
    if (!redis) throw new Error('Redis not initialized');
    return redis;
};

export const blacklistToken = async (token: string, expiry: number) => {
    const r = getRedis();
    await r.set(`bl:${token}`, '1', 'EX', expiry);
};

export const isTokenBlacklisted = async (token: string): Promise<boolean> => {
    const r = getRedis();
    const result = await r.get(`bl:${token}`);
    return result === '1';
};
