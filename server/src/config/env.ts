import 'dotenv/config';

const required = (name: string): string => {
    const value = process.env[name];
    if (!value) {
        throw new Error(`Missing required environment variable: ${name} (see .env.example)`);
    }
    return value;
};

export const env = {
    port: Number(process.env.PORT) || 5000,
    mongoUrl: required('MONGO_URL'),
    jwtSecret: required('JWT_SECRET'),
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
    clientUrl: process.env.CLIENT_URL || 'http://localhost:3000',
};
