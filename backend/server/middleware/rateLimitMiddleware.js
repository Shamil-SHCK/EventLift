/**
 * Lightweight in-memory sliding-window rate limiter middleware.
 * @param {object} options
 * @param {number} options.windowMs - Time window in milliseconds
 * @param {number} options.max - Max requests per IP within windowMs
 * @param {string} options.message - Error message on limit exceeded
 */
export const createRateLimiter = ({ windowMs = 15 * 60 * 1000, max = 20, message = 'Too many requests, please try again later.' } = {}) => {
    const hits = new Map();

    return (req, res, next) => {
        if (process.env.NODE_ENV === 'test' && req.headers['x-enable-rate-limit'] !== 'true') {
            return next();
        }

        const key = `${req.ip || req.socket?.remoteAddress || 'unknown'}:${req.baseUrl}${req.path}`;
        const now = Date.now();
        const windowStart = now - windowMs;

        const timestamps = (hits.get(key) || []).filter((ts) => ts > windowStart);
        if (timestamps.length >= max) {
            return res.status(429).json({ message });
        }

        timestamps.push(now);
        hits.set(key, timestamps);
        return next();
    };
};
