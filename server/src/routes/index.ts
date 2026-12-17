import express from 'express';
import authRoutes from './auth.route';
import conversationRoutes from './conversation.route';

const router = express.Router();

router.get('/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
});

const defaultRoutes = [
    {
        path: '/user',
        route: authRoutes,
    },
    {
        path: '/conversation',
        route: conversationRoutes,
    },
];

defaultRoutes.forEach((route) => {
    router.use(route.path, route.route);
});

export default router;
