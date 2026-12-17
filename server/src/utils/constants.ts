const constants = {
    BAD_REQUEST: "Bad request",
    UNAUTHORIZED: "Authentication required",
    INVALID_TOKEN: "Invalid or expired token",
    INVALID_CREDENTIALS: "Invalid email or password",
    EMAIL_ALREADY_EXIST: "User with this email already exist",
    NOT_FOUND: "Route not found",
    INTERNAL_ERROR: "Something went wrong",

    REGISTRATION_SUCCESS: "User registered successfully",
    LOGIN_SUCCESS: "User logged in successfully",

    USER_NOT_FOUND: "User not found",
    CONVERSATION_NOT_FOUND: "Conversation not found",
    CANNOT_CHAT_WITH_SELF: "You can't start a conversation with yourself",
} as const;

export default constants;
