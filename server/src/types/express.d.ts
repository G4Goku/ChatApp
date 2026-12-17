import { UserDocument } from '../model/user.model';

declare global {
    namespace Express {
        interface Request {
            /** Set by the `auth` middleware for authenticated routes. */
            user?: UserDocument;
        }
    }
}
