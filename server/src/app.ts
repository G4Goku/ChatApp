import express, { NextFunction, Request, Response } from 'express';
import cors from 'cors';
import morgan from 'morgan';
import routes from './routes';
import constants from './utils/constants';
import HttpError from './utils/httpError';
import { env } from './config/env';

export const createApp = () => {
    const app = express();

    app.use(cors({ origin: env.clientUrl }));
    app.use(express.json());
    app.use(morgan('dev'));

    app.use('/api/chat', routes);

    app.use((_req: Request, res: Response) => {
        res.status(404).json({ message: constants.NOT_FOUND });
    });

    // Express recognises an error handler by its four arguments, so `_next` must stay.
    app.use((err: Error & { status?: number; type?: string }, _req: Request, res: Response, _next: NextFunction) => {
        if (err instanceof HttpError) {
            return res.status(err.status).json({ message: err.message });
        }
        if (err.type === 'entity.parse.failed') {
            return res.status(400).json({ message: constants.BAD_REQUEST, error: 'Malformed JSON body' });
        }
        console.error(err);
        return res.status(err.status || 500).json({ message: constants.INTERNAL_ERROR });
    });

    return app;
};
