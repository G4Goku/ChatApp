import Joi from 'joi';
import validate from './validate';

const registerSchema = Joi.object({
    userName: Joi.string().trim().min(2).max(20).required(),
    email: Joi.string().trim().lowercase().email().required(),
    password: Joi.string().min(8).max(128).required(),
});

const loginSchema = Joi.object({
    email: Joi.string().trim().lowercase().email().required(),
    password: Joi.string().required(),
});

const searchSchema = Joi.object({
    q: Joi.string().trim().min(1).max(50).required(),
});

const userValidation = {
    register: validate(registerSchema),
    login: validate(loginSchema),
    search: validate(searchSchema, 'query'),
};

export default userValidation;
