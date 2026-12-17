import express from 'express';
import auth from '../middleware/auth';
import controller from '../controller/conversation.controller';
import validation from '../middleware/validation/conversation.validation';

const router = express.Router();

router.use(auth);

router.get('/', controller.list);
router.post('/direct', validation.createDirect, controller.createDirect);
router.post('/group', validation.createGroup, controller.createGroup);
router.get('/:id', validation.idParam, controller.get);
router.get('/:id/messages', validation.idParam, validation.listMessages, controller.listMessages);
router.post('/:id/messages', validation.idParam, validation.sendMessage, controller.sendMessage);

export default router;
