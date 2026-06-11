import nodemailer from 'nodemailer';
import { createLogger } from '@ecommerce/shared-utils';

const logger = createLogger('notification-service');

const transporter = nodemailer.createTransport({
    host: process.env.MAIL_HOST || 'mailpit',
    port: parseInt(process.env.MAIL_PORT || '1025'),
    secure: false,
});

interface EmailOptions {
    to: string;
    subject: string;
    text?: string;
    html?: string;
}

export const sendEmail = async (options: EmailOptions) => {
    try {
        await transporter.sendMail({
            from: process.env.MAIL_FROM || 'noreply@ecommerce.test',
            ...options,
        });
        logger.info(`Email sent to ${options.to}: ${options.subject}`);
    } catch (err) {
        logger.error({ err }, 'Failed to send email');
    }
};
