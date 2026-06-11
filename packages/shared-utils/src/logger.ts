import pino from 'pino';

export const createLogger = (service: string) => {
    return pino({
        name: service,
        level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
        transport: process.env.NODE_ENV !== 'production'
            ? { target: 'pino-pretty', options: { colorize: true, translateTime: 'HH:MM:ss.l' } }
            : undefined,
        serializers: {
            req: (req) => ({ method: req.method, url: req.url, headers: req.headers }),
            res: (res) => ({ statusCode: res.statusCode }),
            err: pino.stdSerializers.err,
        },
    });
};
