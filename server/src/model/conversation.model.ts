import { Schema, model } from 'mongoose';
import { IConversation } from '../interfaces/interface';
import { MAX_GROUP_NAME_LENGTH } from '../utils/limits';

const conversationSchema = new Schema<IConversation>({
    participants: {
        type: [{ type: Schema.Types.ObjectId, ref: 'User' }],
        required: true,
    },
    isGroup: {
        type: Boolean,
        default: false,
    },
    name: {
        type: String,
        trim: true,
        maxLength: MAX_GROUP_NAME_LENGTH,
    },
    admin: {
        type: Schema.Types.ObjectId,
        ref: 'User',
    },
    directKey: {
        type: String,
        unique: true,
        sparse: true,
    },
    lastMessage: {
        type: Schema.Types.ObjectId,
        ref: 'Message',
    },
}, {
    timestamps: true,
    toJSON: {
        transform: (_doc, ret: Record<string, unknown>) => {
            delete ret.directKey;
            delete ret.__v;
            return ret;
        }
    }
});

// "My conversations, most recent first"
conversationSchema.index({ participants: 1, updatedAt: -1 });

const Conversation = model<IConversation>('Conversation', conversationSchema);

export default Conversation;
