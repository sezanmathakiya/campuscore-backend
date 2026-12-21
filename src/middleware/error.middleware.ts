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

    console.error(
        "Unhandled API error:",
        error instanceof Error ? error.name : "Unknown"
    );

    res.status(500).json({
        success: false,
        message: "Internal server error"
    });
};
