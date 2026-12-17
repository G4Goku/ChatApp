import { Server, Socket } from 'socket.io';
import { Server as HttpServer } from 'http';
import { env } from '../config/env';

export default class HandleSocket {
    static InitiateSocketIo(server: HttpServer) {
        const io = new Server(server, {
            cors: {
                origin: env.clientUrl,
                methods: ['GET', 'POST'],
            }
        });

        io.on('connection', (socket: Socket) => {
            console.log(`Socket connected: ${socket.id}`);

            // Handle additional socket events here, e.g., message, disconnect
            socket.on('disconnect', () => {
                console.log(`Socket disconnected: ${socket.id}`);
            });
        });

        return io;
    }
}
