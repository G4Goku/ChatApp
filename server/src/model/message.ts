import { Schema, model } from 'mongoose';
import { IMessage } from '../interfaces/interface';

const messageSchema = new Schema<IMessage>({
    ConversationId: {
        type: String
    },
    sender: {
        type: String
    },
    text: {
        type: String
    }
}, {
    timestamps: true
});

const Message = model<IMessage>('Message', messageSchema);

export default Message;
