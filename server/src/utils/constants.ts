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
} as const;

export default constants;
