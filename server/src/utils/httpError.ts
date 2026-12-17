/** Throw from services/controllers to send `{ message }` with the given status code. */
export class HttpError extends Error {
    constructor(public status: number, message: string) {
        super(message);
        this.name = 'HttpError';
    }
}

export default HttpError;
