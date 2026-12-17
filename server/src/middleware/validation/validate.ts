import { NextFunction, Request, Response } from 'express';
import Joi from 'joi';
import constants from '../../utils/constants';

type Source = 'body' | 'query' | 'params';

/** Validates `req[source]` against the schema and replaces it with the cleaned (trimmed, converted) value. */
export const validate = (schema: Joi.ObjectSchema, source: Source = 'body') =>
    (req: Request, res: Response, next: NextFunction) => {
        const { error, value } = schema.validate(req[source] ?? {}, { stripUnknown: true });
        if (error) {
            return res.status(400).json({ message: constants.BAD_REQUEST, error: error.details[0].message });
        }
        (req as unknown as Record<Source, unknown>)[source] = value;
        return next();
    };

/** A MongoDB ObjectId as a 24-character hex string. */
export const objectId = () =>
    Joi.string().hex().length(24).messages({ 'string.hex': '{{#label}} must be a valid id', 'string.length': '{{#label}} must be a valid id' });

export default validate;
