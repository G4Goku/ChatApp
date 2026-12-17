import { NextFunction, Request, Response } from 'express';
import authService from '../service/auth.service';
import constants from '../utils/constants';

const isDuplicateKeyError = (error: unknown) =>
    typeof error === 'object' && error !== null && (error as { code?: number }).code === 11000;

const register = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { userName, email, password } = req.body;
        const existing = await authService.getUserByEmail(email);
        if (existing) return res.status(409).json({ message: constants.EMAIL_ALREADY_EXIST });

        const user = await authService.register({ userName, email, password });
        const token = authService.generateToken(user.id);
        return res.status(201).json({ message: constants.REGISTRATION_SUCCESS, token, user });
    } catch (error) {
        // Two simultaneous sign-ups with the same email both pass the check above; the unique index catches the second.
        if (isDuplicateKeyError(error)) return res.status(409).json({ message: constants.EMAIL_ALREADY_EXIST });
        return next(error);
    }
};

const login = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { email, password } = req.body;
        const user = await authService.getUserByEmail(email, true);
        // Same message for unknown email and wrong password, so the API doesn't reveal which emails are registered.
        if (!user || !(await authService.verifyPassword(password, user.password))) {
            return res.status(401).json({ message: constants.INVALID_CREDENTIALS });
        }
        const token = authService.generateToken(user.id);
        return res.status(200).json({ message: constants.LOGIN_SUCCESS, token, user });
    } catch (error) {
        return next(error);
    }
};

const me = (req: Request, res: Response) => res.status(200).json({ user: req.user });

export default {
    register,
    login,
    me,
};
