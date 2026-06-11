import * as Minio from 'minio';

const minioClient = new Minio.Client({
    endPoint: process.env.MINIO_ENDPOINT || 'minio:9000',
    accessKey: process.env.MINIO_ACCESS_KEY || 'minioadmin',
    secretKey: process.env.MINIO_SECRET_KEY || 'minioadmin123',
    useSSL: false,
});

const BUCKET = process.env.MINIO_BUCKET || 'ecommerce-assets';

export const ensureBucket = async () => {
    const exists = await minioClient.bucketExists(BUCKET);
    if (!exists) await minioClient.makeBucket(BUCKET);
};

export const uploadFile = async (key: string, buffer: Buffer, mimeType: string) => {
    await minioClient.putObject(BUCKET, key, buffer, buffer.length, { 'Content-Type': mimeType });
    const publicUrl = `${process.env.MINIO_PUBLIC_URL || 'http://localhost:9000'}/${BUCKET}/${key}`;
    return { key, url: publicUrl };
};

export const deleteFile = async (key: string) => {
    await minioClient.removeObject(BUCKET, key);
};

export { minioClient, BUCKET };
