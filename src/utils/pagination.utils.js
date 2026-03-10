/**
 * Extract pagination parameters from request query
 */
export const getPaginationOptions = (query) => {
    if (query.pagination === "false") {
        return { page: 1, limit: 0, skip: 0 };
    }
    const page = parseInt(query.page, 10) || 1;
    const limit = parseInt(query.limit, 10) || 10;
    const skip = (page - 1) * limit;

    return { page, limit, skip };
};

/**
 * Generate standardized pagination metadata
 */
export const getPaginationMetadata = (total, page, limit) => {
    return {
        total,
        page,
        pages: limit > 0 ? Math.ceil(total / limit) : 1,
        limit
    };
};
