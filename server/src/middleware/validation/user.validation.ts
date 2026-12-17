import { NextFunction, Request, Response } from 'express';
import Joi from 'joi';
import constants from '../../utils/constants';

const validate = (schema: Joi.ObjectSchema) => (req: Request, res: Response, next: NextFunction) => {
    const { error, value } = schema.validate(req.body ?? {}, { stripUnknown: true });
    if (error) {
        return res.status(400).json({ message: constants.BAD_REQUEST, error: error.details[0].message });
    }
    req.body = value;
    return next();
};

const registerSchema = Joi.object({
    userName: Joi.string().trim().min(2).max(20).required(),
    email: Joi.string().trim().lowercase().email().required(),
    password: Joi.string().min(8).max(128).required(),
});

const loginSchema = Joi.object({
    email: Joi.string().trim().lowercase().email().required(),
    password: Joi.string().required(),
});

const authValidation = {
    register: validate(registerSchema),
    login: validate(loginSchema),
};

export default authValidation;
