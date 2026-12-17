import { NextFunction, Request, Response } from 'express';
import authService from '../service/auth.service';
import constants from '../utils/constants';

/** Requires an `Authorization: Bearer <token>` header and attaches the user to `req.user`. */
export const auth = async (req: Request, res: Response, next: NextFunction) => {
    const header = req.header('authorization');
    const token = header?.startsWith('Bearer ') ? header.slice('Bearer '.length) : undefined;
    if (!token) return res.status(401).json({ message: constants.UNAUTHORIZED });

    let userId: string | undefined;
    try {
        userId = authService.verifyToken(token).sub;
    } catch {
        return res.status(401).json({ message: constants.INVALID_TOKEN });
    }
    if (!userId) return res.status(401).json({ message: constants.INVALID_TOKEN });

    try {
        const user = await authService.getUserById(userId);
        if (!user) return res.status(401).json({ message: constants.INVALID_TOKEN });
        req.user = user;
        return next();
    } catch (error) {
        return next(error);
    }
};

export default auth;
