import { Request, Response } from 'express';
import asyncHandler from '../utils/asyncHandler';
import userService from '../service/user.service';

const search = asyncHandler(async (req: Request, res: Response) => {
    const users = await userService.searchUsers(String(req.query.q), req.user!.id);
    res.status(200).json({ users });
});

export default {
    search,
};
