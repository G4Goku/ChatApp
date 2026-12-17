import { Types } from 'mongoose';

export interface IUser {
    userName: string;
    email: string;
    password: string;
    /** When the user's last open connection closed. */
    lastSeen?: Date;
    createdAt: Date;
    updatedAt: Date;
}

export interface IConversation {
    participants: Types.ObjectId[];
    isGroup: boolean;
    /** Group chats only. */
    name?: string;
    /** Group chats only: the user who created the group. */
    admin?: Types.ObjectId;
    /** Direct chats only: both user ids, sorted and joined with "_". Unique, so a pair has one conversation. */
    directKey?: string;
    lastMessage?: Types.ObjectId;
    createdAt: Date;
    updatedAt: Date;
}

export interface IMessage {
    conversation: Types.ObjectId;
    sender: Types.ObjectId;
    text: string;
    createdAt: Date;
    updatedAt: Date;
}
