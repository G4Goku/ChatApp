import express from 'express';
import auth from '../middleware/auth';
import authController from '../controller/auth.controller';
import userController from '../controller/user.controller';
import userValidation from '../middleware/validation/user.validation';

const router = express.Router();

router.post('/register', userValidation.register, authController.register);
router.post('/login', userValidation.login, authController.login);
router.get('/me', auth, authController.me);
router.get('/search', auth, userValidation.search, userController.search);

export default router;
