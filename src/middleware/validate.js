import { AppError } from "../utils/app-error.js";

/**
 * Runs a validator function against the request and attaches validated data
 * or forwards a 400 AppError to the error handler.
 */
export function validate(validatorFn) {
    return (request, _response, next) => {
        const result = validatorFn(request);
        if (result?.error) {
            return next(new AppError(400, result.error, result.details));
        }
        if (result?.data !== undefined) {
            request.validated = result.data;
        }
        return next();
    };
}
