import { Schema, model } from 'mongoose';
import { IMessage } from '../interfaces/interface';
import { MAX_MESSAGE_LENGTH } from '../utils/limits';

const messageSchema = new Schema<IMessage>({
    conversation: {
        type: Schema.Types.ObjectId,
        ref: 'Conversation',
        required: true,
    },
    sender: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    text: {
        type: String,
        required: true,
        trim: true,
        maxLength: MAX_MESSAGE_LENGTH,
    },
}, {
    timestamps: true,
    toJSON: {
        transform: (_doc, ret: Record<string, unknown>) => {
            delete ret.__v;
            return ret;
        }
    }
});

// Paginating a conversation's history newest-first by _id
messageSchema.index({ conversation: 1, _id: -1 });

const Message = model<IMessage>('Message', messageSchema);

export default Message;
