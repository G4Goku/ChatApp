import bcrypt from 'bcrypt';
import jwt, { JwtPayload, SignOptions } from 'jsonwebtoken';
import User from '../model/user.model';
import { env } from '../config/env';

const SALT_ROUNDS = 10;

interface RegisterInput {
    userName: string;
    email: string;
    password: string;
}

const getUserByEmail = (email: string, withPassword = false) => {
    const query = User.findOne({ email: email.toLowerCase() });
    return withPassword ? query.select('+password') : query;
};

const getUserById = (id: string) => User.findById(id);

const register = async ({ userName, email, password }: RegisterInput) => {
    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
    return User.create({ userName, email, password: hashedPassword });
};

const verifyPassword = (password: string, hash: string) => bcrypt.compare(password, hash);

const generateToken = (userId: string) =>
    jwt.sign({ sub: userId }, env.jwtSecret, {
        expiresIn: env.jwtExpiresIn as SignOptions['expiresIn'],
    });

const verifyToken = (token: string) => jwt.verify(token, env.jwtSecret) as JwtPayload;

export default {
    getUserByEmail,
    getUserById,
    register,
    verifyPassword,
    generateToken,
    verifyToken,
};
