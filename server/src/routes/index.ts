import express from 'express';
import authRoutes from './auth.route';

const router = express.Router();

router.get('/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
});

const defaultRoutes = [
    {
        path: '/user',
        route: authRoutes,
    },
    // { path: '/conversation', route: conversationRoutes },
    // { path: '/message', route: messageRoutes },
];

defaultRoutes.forEach((route) => {
    router.use(route.path, route.route);
});

export default router;
