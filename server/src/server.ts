import http from 'http';
import mongoose from 'mongoose';
import { env } from './config/env';
import { createApp } from './app';
import HandleSocket from './socket/socket';

const start = async () => {
    await mongoose.connect(env.mongoUrl);
    console.log('MongoDB connected');

    const server = http.createServer(createApp());
    HandleSocket.InitiateSocketIo(server);

    server.listen(env.port, () => console.log(`App listening on port ${env.port}`));
};

start().catch((error) => {
    console.error('Failed to start server:', error.message);
    process.exit(1);
});
