import rateLimit from "express-rate-limit";
import AppError from "../utils/AppError.js";

export const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: process.env.NODE_ENV === "development" ? 1000 : 100, // Higher limit in dev
    message: "Too many requests from this IP, please try again after 15 minutes",
    handler: (req, res, next, options) => {
        next(new AppError(options.message, 429));
    },
    standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
    legacyHeaders: false, // Disable the `X-RateLimit-*` headers
});

export const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // Limit each IP to 100 login/register requests per 15 mins
    message: "Too many login attempts, please try again after 15 minutes",
    handler: (req, res, next, options) => {
        next(new AppError(options.message, 429));
    },
    standardHeaders: true,
    legacyHeaders: false,
});
