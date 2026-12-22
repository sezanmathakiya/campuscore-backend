import cors from "cors";
import { rateLimit } from "express-rate-limit";

const origins = (
    process.env.CORS_ORIGINS ||
    "http://localhost:5173,http://127.0.0.1:5173"
)
    .split(",")
    .map(origin => origin.trim())
    .filter(Boolean);

export const corsMiddleware = cors({
    origin(origin, callback) {
        callback(
            null,
            !origin || origins.includes(origin)
        );
    },
    methods: [
        "GET",
        "POST",
        "PATCH",
        "PUT",
        "DELETE",
        "OPTIONS"
    ],
    allowedHeaders: [
        "Content-Type",
        "Authorization"
    ],
    credentials: false,
    maxAge: 600
});

export const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many requests"
    }
});

export const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: () => {
        if (process.env.NODE_ENV !== "test") return 20;

        try {
            const url = new URL(process.env.DATABASE_URL ?? "");

            const isolatedRegression =
                url.protocol === "postgresql:" &&
                url.hostname === "127.0.0.1" &&
                url.port === "55432" &&
                /^\/campuscore_regression_\d+$/.test(url.pathname);

            return isolatedRegression ? 300 : 20;
        } catch {
            return 20;
        }
    },
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many authentication attempts"
    }
});

export const uploadLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    skip: req => req.method !== "POST",
    message: {
        success: false,
        message: "Upload rate limit exceeded"
    }
});
