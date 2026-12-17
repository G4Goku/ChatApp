import { Schema, model } from 'mongoose';
import { IConversation } from '../interfaces/interface';

const conversationSchema = new Schema<IConversation>({
    members: {
        type: [String],
        required: true,
    }
}, {
    timestamps: true
});

const Conversation = model<IConversation>('Conversation', conversationSchema);

export default Conversation;
