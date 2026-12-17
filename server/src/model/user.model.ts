import { Schema, model, HydratedDocument } from 'mongoose';
import { IUser } from '../interfaces/interface';

const userSchema = new Schema<IUser>({
    userName: {
        type: String,
        required: true,
        trim: true,
        minLength: 2,
        maxLength: 20
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    password: {
        type: String,
        required: true,
        // Never returned by queries unless explicitly requested with .select('+password')
        select: false
    },
    lastSeen: {
        type: Date
    }
}, {
    timestamps: true,
    toJSON: {
        transform: (_doc, ret: Record<string, unknown>) => {
            delete ret.password;
            delete ret.__v;
            return ret;
        }
    }
});

export type UserDocument = HydratedDocument<IUser>;

/** The only fields of *other* users that the API exposes. */
export const PUBLIC_USER_FIELDS = 'userName lastSeen';

const User = model<IUser>('User', userSchema);

export default User;
