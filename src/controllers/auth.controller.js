import AuthService from "../services/AuthService.js";
import AppError from "../utils/AppError.js";

const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
};

export const register = async (req, res, next) => {
    try {
        // If the user attempts to create an admin, check if the requester is an admin
        // if (req.body.role === "admin") {
        //     if (!req.user || req.user.role !== "admin") {
        //         return next(new AppError("Admin cannot be created from this route", 401));
        //     }
        // }

        const user = await AuthService.register(req.body);
        res.status(201).json({
            status: "success",
            message: `${req.body.role === "admin" ? "Admin" : "User"} registered successfully`,
            data: user
        });
    } catch (error) {
        next(error);
    }
};

export const login = async (req, res, next) => {
    try {
        const { email, password } = req.body;
        const { user, accessToken, refreshToken } = await AuthService.login(email, password);

        res.cookie("refreshToken", refreshToken, cookieOptions);

        res.status(200).json({
            status: "success",
            accessToken,
            data: user
        });
    } catch (error) {
        next(error);
    }
};

export const refresh = async (req, res, next) => {
    try {
        const token = req.cookies.refreshToken;
        const { user, accessToken, refreshToken } = await AuthService.refresh(token);

        res.cookie("refreshToken", refreshToken, cookieOptions);

        res.status(200).json({
            status: "success",
            accessToken,
            data: user
        });
    } catch (error) {
        next(error);
    }
};

export const logout = async (req, res, next) => {
    try {
        const token = req.cookies.refreshToken;
        await AuthService.logout(token);

        res.clearCookie("refreshToken");
        res.status(200).json({
            status: "success",
            message: "Logged out successfully"
        });
    } catch (error) {
        next(error);
    }
};

export const logoutAll = async (req, res, next) => {
    try {
        await AuthService.logoutAll(req.user.id);

        res.clearCookie("refreshToken");
        res.status(200).json({
            status: "success",
            message: "Logged out from all devices successfully"
        });
    } catch (error) {
        next(error);
    }
};