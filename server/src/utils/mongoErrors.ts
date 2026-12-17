/** True for MongoDB's E11000 error, raised when an insert violates a unique index. */
export const isDuplicateKeyError = (error: unknown) =>
    typeof error === 'object' && error !== null && (error as { code?: number }).code === 11000;
