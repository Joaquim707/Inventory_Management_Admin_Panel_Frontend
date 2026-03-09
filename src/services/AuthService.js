import User from "../models/User.js";
import AppError from "../utils/AppError.js";
import { generateAccessToken, generateRefreshToken } from "../utils/jwt.js";
import jwt from "jsonwebtoken";

class AuthService {
    static async register(userData) {
        const { name, email, password, role } = userData;

        const existingUser = await User.findOne({ email });
        if (existingUser) {
            throw new AppError("Email already in use", 400);
        }

        const user = await User.create({ name, email, password, role });
        user.password = undefined; // Don't return password
        return user;
    }

    static async login(email, password) {
        // Ensure we select refreshTokens to update the array
        const user = await User.findOne({ email }).select("+password +refreshTokens");

        if (!user || !(await user.correctPassword(password, user.password))) {
            throw new AppError("Invalid email or password", 401);
        }

        const accessToken = generateAccessToken(user);
        const refreshToken = generateRefreshToken(user);

        // Add new refresh token to array (Support multiple devices)
        user.refreshTokens.push(refreshToken);

        // Limit number of sessions (e.g., max 5 devices)
        if (user.refreshTokens.length > 5) {
            user.refreshTokens.shift();
        }

        await user.save({ validateBeforeSave: false });

        user.password = undefined;
        return { user, accessToken, refreshToken };
    }

    static async refresh(token) {
        try {
            const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
            const user = await User.findById(decoded.id).select("+refreshTokens");

            if (!user || !user.refreshTokens.includes(token)) {
                // TOKEN REUSE DETECTION
                // If the token is valid but not in the whitelist, it might have been used before.
                // This indicates a potential token theft/reuse attack.
                // SECURITY ACTION: Revoke all tokens for this user.
                if (user) {
                    user.refreshTokens = [];
                    await user.save({ validateBeforeSave: false });
                }
                throw new AppError("Security alert: Session hijacked. Please log in again.", 403);
            }

            const accessToken = generateAccessToken(user);
            const newRefreshToken = generateRefreshToken(user);

            // Token Rotation: Replace old token with new one
            user.refreshTokens = user.refreshTokens.map(rt => rt === token ? newRefreshToken : rt);
            await user.save({ validateBeforeSave: false });

            user.refreshTokens = undefined;
            user.password = undefined;
            return { user, accessToken, refreshToken: newRefreshToken };
        } catch (err) {
            if (err instanceof AppError) throw err;
            throw new AppError("Invalid or expired session", 403);
        }
    }

    static async logout(token) {
        if (!token) return;

        const user = await User.findOne({ refreshTokens: token }).select("+refreshTokens");
        if (user) {
            user.refreshTokens = user.refreshTokens.filter(rt => rt !== token);
            await user.save({ validateBeforeSave: false });
        }
    }

    static async logoutAll(userId) {
        const user = await User.findById(userId).select("+refreshTokens");
        if (user) {
            user.refreshTokens = [];
            await user.save({ validateBeforeSave: false });
        }
    }
}

export default AuthService;
