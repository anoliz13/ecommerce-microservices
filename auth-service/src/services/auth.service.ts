import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import prisma from '../utils/prisma';
import { getRedis, blacklistToken } from '../utils/redis';
import { AppError, ConflictError, UnauthorizedError } from '@ecommerce/shared-utils';
import { JwtPayload, UserRole } from '@ecommerce/shared-types';

interface TokenPair {
    accessToken: string;
    refreshToken: string;
}

export const generateTokens = (payload: JwtPayload): TokenPair => {
    const accessToken = jwt.sign(payload, process.env.JWT_ACCESS_SECRET || 'access-secret', {
        expiresIn: process.env.JWT_ACCESS_EXPIRY || '15m',
    });
    const refreshToken = jwt.sign(payload, process.env.JWT_REFRESH_SECRET || 'refresh-secret', {
        expiresIn: process.env.JWT_REFRESH_EXPIRY || '7d',
    });
    return { accessToken, refreshToken };
};

export const registerUser = async (email: string, password: string, role: UserRole = UserRole.CUSTOMER) => {
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) throw new ConflictError('Email already registered');

    const hashedPassword = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({
        data: { email, password: hashedPassword, role },
    });

    const payload: JwtPayload = { userId: user.id, email: user.email, role: user.role as UserRole };
    const tokens = generateTokens(payload);

    await prisma.refreshToken.create({
        data: { token: tokens.refreshToken, userId: user.id, expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) },
    });

    const r = getRedis();
    await r.publish('user:events', JSON.stringify({
        userId: user.id, email: user.email, action: 'created', timestamp: new Date().toISOString(),
    }));

    return { user: { id: user.id, email: user.email, role: user.role }, tokens };
};

export const loginUser = async (email: string, password: string) => {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !user.password) throw new UnauthorizedError('Invalid credentials');
    if (!user.isActive) throw new UnauthorizedError('Account is disabled');

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) throw new UnauthorizedError('Invalid credentials');

    await prisma.user.update({ where: { id: user.id }, data: { lastLogin: new Date() } });

    const payload: JwtPayload = { userId: user.id, email: user.email, role: user.role as UserRole };
    const tokens = generateTokens(payload);

    await prisma.refreshToken.create({
        data: { token: tokens.refreshToken, userId: user.id, expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) },
    });

    return { user: { id: user.id, email: user.email, role: user.role }, tokens };
};

export const refreshAccessToken = async (refreshToken: string) => {
    const stored = await prisma.refreshToken.findUnique({ where: { token: refreshToken } });
    if (!stored || stored.isRevoked || stored.expiresAt < new Date()) {
        throw new UnauthorizedError('Invalid refresh token');
    }

    try {
        const payload = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET || 'refresh-secret') as JwtPayload;
        const user = await prisma.user.findUnique({ where: { id: payload.userId } });
        if (!user || !user.isActive) throw new UnauthorizedError('User not found or disabled');

        await prisma.refreshToken.update({ where: { id: stored.id }, data: { isRevoked: true } });

        const newPayload: JwtPayload = { userId: user.id, email: user.email, role: user.role as UserRole };
        const tokens = generateTokens(newPayload);

        await prisma.refreshToken.create({
            data: { token: tokens.refreshToken, userId: user.id, expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) },
        });

        return tokens;
    } catch {
        throw new UnauthorizedError('Invalid refresh token');
    }
};

export const logoutUser = async (userId: string, accessToken: string, refreshToken: string) => {
    await prisma.refreshToken.updateMany({
        where: { token: refreshToken, userId },
        data: { isRevoked: true },
    });

    const decoded = jwt.decode(accessToken) as any;
    if (decoded?.exp) {
        const ttl = decoded.exp - Math.floor(Date.now() / 1000);
        if (ttl > 0) await blacklistToken(accessToken, ttl);
    }
};
