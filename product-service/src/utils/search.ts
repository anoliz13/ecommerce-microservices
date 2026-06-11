import prisma from './prisma';

export const searchProducts = async (query: string, page = 1, limit = 20) => {
    const skip = (page - 1) * limit;
    const where = {
        isActive: true,
        OR: [
            { name: { contains: query, mode: 'insensitive' as const } },
            { description: { contains: query, mode: 'insensitive' as const } },
            { sku: { contains: query, mode: 'insensitive' as const } },
        ],
    };
    const [products, total] = await Promise.all([
        prisma.product.findMany({ where, include: { images: true, category: true }, skip, take: limit }),
        prisma.product.count({ where }),
    ]);
    return { products, total, page, limit, totalPages: Math.ceil(total / limit) };
};
