import Joi from 'joi';
import validate, { objectId } from './validate';
import {
    DEFAULT_PAGE_SIZE, MAX_GROUP_MEMBERS, MAX_GROUP_NAME_LENGTH, MAX_MESSAGE_LENGTH, MAX_PAGE_SIZE,
} from '../../utils/limits';

const messageText = () => Joi.string().trim().min(1).max(MAX_MESSAGE_LENGTH).required();

/** Raw schemas, shared by the REST middleware below and the socket event handlers. */
export const conversationSchemas = {
    idParam: Joi.object({ id: objectId().required() }),
    createDirect: Joi.object({
        userId: objectId().required(),
    }),
    createGroup: Joi.object({
        name: Joi.string().trim().min(1).max(MAX_GROUP_NAME_LENGTH).required(),
        // The creator is added automatically; a group needs at least two other people.
        memberIds: Joi.array().items(objectId()).min(2).max(MAX_GROUP_MEMBERS - 1).unique().required(),
    }),
    listMessages: Joi.object({
        before: objectId(),
        limit: Joi.number().integer().min(1).max(MAX_PAGE_SIZE).default(DEFAULT_PAGE_SIZE),
    }),
    sendMessage: Joi.object({
        text: messageText(),
    }),
    socketSendMessage: Joi.object({
        conversationId: objectId().required(),
        text: messageText(),
    }),
    socketTyping: Joi.object({
        conversationId: objectId().required(),
    }),
    socketPresenceQuery: Joi.object({
        userIds: Joi.array().items(objectId()).max(MAX_PAGE_SIZE * 2).required(),
    }),
};

const conversationValidation = {
    idParam: validate(conversationSchemas.idParam, 'params'),
    createDirect: validate(conversationSchemas.createDirect),
    createGroup: validate(conversationSchemas.createGroup),
    listMessages: validate(conversationSchemas.listMessages, 'query'),
    sendMessage: validate(conversationSchemas.sendMessage),
};

export default conversationValidation;
