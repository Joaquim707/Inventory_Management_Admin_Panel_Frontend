import jwt from "jsonwebtoken";
import { promisify } from "util";
import User from "../models/User.js";
import AppError from "../utils/AppError.js";
import logger from "../utils/logger.js";

export const protect = async (req, res, next) => {
    try {
        // 1) Getting token and check if it's there
        let token;
        if (req.headers.authorization && req.headers.authorization.startsWith("Bearer")) {
            token = req.headers.authorization.split(" ")[1];
        }

        if (!token) {
            return next(new AppError("You are not logged in! Please log in to get access.", 401));
        }

        // 2) Verification token
        const decoded = await promisify(jwt.verify)(token, process.env.JWT_ACCESS_SECRET);

        // 3) Check if user still exists and is active
        const currentUser = await User.findById(decoded.id).select("+active");
        if (!currentUser || !currentUser.active) {
            return next(new AppError("The user belonging to this token no longer exists or is inactive.", 401));
        }

        // GRANT ACCESS TO PROTECTED ROUTE
        req.user = currentUser;
        next();
    } catch (error) {
        next(error);
    }
};

export const restrictTo = (...roles) => {
    return (req, res, next) => {
        if (!roles.includes(req.user.role)) {
            return next(new AppError("You do not have permission to perform this action", 403));
        }
        next();
    };
};
