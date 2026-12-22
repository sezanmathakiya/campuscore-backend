import { ZodError } from "zod";
import type {
    RequestHandler,
    ErrorRequestHandler
} from "express";

export const notFound: RequestHandler = (
    _req, res
) => {
    res.status(404).json({
        success: false,
        message: "Route not found"
    });
};

export const globalErrorHandler: ErrorRequestHandler = (
    error, _req, res, next
) => {

    if (res.headersSent) {
        return next(error);
    }

    if (error?.type === "entity.too.large") {
        res.status(413).json({
            success: false,
            message: "Request body too large"
        });
        return;
    }

    if (error?.type === "entity.parse.failed") {
        res.status(400).json({
            success: false,
            message: "Invalid JSON"
        });
        return;
    }

    if (error instanceof ZodError) {
        res.status(400).json({ success: false, message: "Invalid request", issues: error.issues });
        return;
    }
    const statuses: Record<string, number> = { P2002: 409, P2003: 409, P2025: 404, P2034: 409 };
    const status = statuses[String(error?.code)];
    if (status) {
        res.status(status).json({ success: false, message: status === 404 ? "Resource not found" : "Database constraint or transaction conflict" });
        return;
    }
    console.error(
        "Unhandled API error:",
        error instanceof Error ? error.name : "Unknown"
    );

    res.status(500).json({
        success: false,
        message: "Internal server error"
    });
};
