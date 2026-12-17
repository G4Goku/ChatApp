import Joi from 'joi';
import validate, { objectId } from './validate';
import {
    DEFAULT_PAGE_SIZE, MAX_GROUP_MEMBERS, MAX_GROUP_NAME_LENGTH, MAX_MESSAGE_LENGTH, MAX_PAGE_SIZE,
} from '../../utils/limits';

const conversationValidation = {
    idParam: validate(Joi.object({ id: objectId().required() }), 'params'),

    createDirect: validate(Joi.object({
        userId: objectId().required(),
    })),

    createGroup: validate(Joi.object({
        name: Joi.string().trim().min(1).max(MAX_GROUP_NAME_LENGTH).required(),
        // The creator is added automatically; a group needs at least two other people.
        memberIds: Joi.array().items(objectId()).min(2).max(MAX_GROUP_MEMBERS - 1).unique().required(),
    })),

    listMessages: validate(Joi.object({
        before: objectId(),
        limit: Joi.number().integer().min(1).max(MAX_PAGE_SIZE).default(DEFAULT_PAGE_SIZE),
    }), 'query'),

    sendMessage: validate(Joi.object({
        text: Joi.string().trim().min(1).max(MAX_MESSAGE_LENGTH).required(),
    })),
};

export default conversationValidation;
