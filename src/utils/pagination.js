/**
 * Reusable server-side pagination and regex sanitization utilities.
 */

export function parsePaginationParams(query = {}, options = {}) {
    const defaultPage = options.defaultPage || 1;
    const defaultLimit = options.defaultLimit || 10;
    const maxLimit = options.maxLimit || 100;

    let page = parseInt(query.page, 10);
    if (isNaN(page) || page < 1) {
        page = defaultPage;
    }

    let limit = parseInt(query.limit, 10);
    if (isNaN(limit) || limit < 1) {
        limit = defaultLimit;
    } else if (limit > maxLimit) {
        limit = maxLimit;
    }

    const skip = (page - 1) * limit;

    return {
        page,
        limit,
        skip,
        getMeta(total) {
            const safeTotal = typeof total === "number" && total >= 0 ? total : 0;
            const totalPages = Math.ceil(safeTotal / limit);

            return {
                page,
                limit,
                total: safeTotal,
                totalPages,
                hasNextPage: page < totalPages,
                hasPrevPage: page > 1 && totalPages > 0,
            };
        },
    };
}

/**
 * Escapes regex special characters to prevent ReDoS and NoSQL regex injection.
 */
export function escapeRegex(text) {
    if (typeof text !== "string") return "";
    return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
