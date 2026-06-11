import Redis from 'ioredis';
export let redis: Redis;
export const initRedis = async () => {
    redis = new Redis(process.env.REDIS_URL || 'redis://redis:6379');
    return redis;
};
export const getRedis = () => { if (!redis) throw new Error('Redis not initialized'); return redis; };
