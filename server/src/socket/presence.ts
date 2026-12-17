/**
 * Who is online, counted per connection so a user with two tabs open stays online until both close.
 * Kept in memory: correct for a single server process. Running several instances would need a shared
 * store (for example the Socket.io Redis adapter plus Redis for this map).
 */
class PresenceTracker {
    private connections = new Map<string, Set<string>>();

    /** Returns true if this is the user's first open connection (they just came online). */
    add(userId: string, socketId: string) {
        const sockets = this.connections.get(userId) ?? new Set<string>();
        sockets.add(socketId);
        this.connections.set(userId, sockets);
        return sockets.size === 1;
    }

    /** Returns true if this was the user's last open connection (they just went offline). */
    remove(userId: string, socketId: string) {
        const sockets = this.connections.get(userId);
        if (!sockets) return false;
        sockets.delete(socketId);
        if (sockets.size > 0) return false;
        this.connections.delete(userId);
        return true;
    }

    isOnline = (userId: string) => this.connections.has(userId);
}

export const presence = new PresenceTracker();
