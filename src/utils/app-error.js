export class AppError extends Error {
    constructor(statusCodeOrMessage = 500, messageOrStatusCode = "Internal Server Error", details = undefined) {
        let statusCode = 500;
        let message = "Internal Server Error";

        if (typeof statusCodeOrMessage === "number") {
            statusCode = statusCodeOrMessage;
            if (typeof messageOrStatusCode === "string") {
                message = messageOrStatusCode;
            }
        } else if (typeof messageOrStatusCode === "number") {
            statusCode = messageOrStatusCode;
            if (typeof statusCodeOrMessage === "string") {
                message = statusCodeOrMessage;
            }
        } else if (typeof statusCodeOrMessage === "string") {
            message = statusCodeOrMessage;
        }

        super(message);
        this.name = "AppError";
        this.statusCode = statusCode;
        this.isOperational = true;
        if (details !== undefined) {
            this.details = details;
        }
    }
}
