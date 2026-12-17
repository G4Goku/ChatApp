export interface IUser {
    userName: string;
    email: string;
    password: string;
    createdAt: Date;
    updatedAt: Date;
}

export interface IConversation {
    members: string[];
    createdAt: Date;
    updatedAt: Date;
}

export interface IMessage {
    ConversationId: string;
    text: string;
    sender: string;
    createdAt: Date;
    updatedAt: Date;
}
