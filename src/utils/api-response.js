export function sendAPIResponse(
    response,
    data = null,
    success = true,
    statusCode = 200,
    message = "Success",
    meta = undefined
) {
    const payload = {
        success,
        message,
        data,
    };

    if (meta !== undefined) {
        payload.meta = meta;
    }

    return response.status(statusCode).json(payload);
}
