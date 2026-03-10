import User from "../models/User.js";
import AppError from "../utils/AppError.js";
import { getPaginationOptions, getPaginationMetadata } from "../utils/pagination.utils.js";

// @desc    Get all users
// @route   GET /api/users
// @access  Private/Admin
export const getUsers = async (req, res, next) => {
    try {
        const { page, limit, skip } = getPaginationOptions(req.query);

        const total = await User.countDocuments();
        const users = await User.find()
            .select("-refreshTokens")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit);

        res.status(200).json({
            status: "success",
            data: {
                users,
                pagination: getPaginationMetadata(total, page, limit)
            }
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Create a new user
// @route   POST /api/users
// @access  Private/Admin
export const createUser = async (req, res, next) => {
    try {
        const { name, email, password, role } = req.body;

        // Check if user already exists
        const userExists = await User.findOne({ email });
        if (userExists) {
            return next(new AppError("User already exists with this email", 400));
        }

        const user = await User.create({
            name,
            email,
            password,
            role
        });

        res.status(201).json({
            status: "success",
            data: user
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Update a user
// @route   PUT /api/users/:id
// @access  Private/Admin
export const updateUser = async (req, res, next) => {
    try {
        const { name, email, role } = req.body;

        const user = await User.findById(req.params.id);

        if (!user) {
            return next(new AppError("User not found", 404));
        }

        user.name = name || user.name;
        user.email = email || user.email;
        user.role = role || user.role;

        await user.save();

        res.status(200).json({
            status: "success",
            data: user
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Delete a user
// @route   DELETE /api/users/:id
// @access  Private/Admin
export const deleteUser = async (req, res, next) => {
    try {
        const user = await User.findById(req.params.id);

        if (!user) {
            return next(new AppError("User not found", 404));
        }

        // Prevent admin from deleting themselves (optional but good practice)
        if (user._id.toString() === req.user.id) {
            return next(new AppError("You cannot delete your own account here", 400));
        }

        await User.findByIdAndDelete(req.params.id);

        res.status(204).json({
            status: "success",
            data: null
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Reset user password
// @route   PUT /api/users/:id/reset-password
// @access  Private/Superadmin
export const resetPassword = async (req, res, next) => {
    try {
        const { password } = req.body;

        const user = await User.findById(req.params.id);

        if (!user) {
            return next(new AppError("User not found", 404));
        }

        user.password = password;
        await user.save();

        res.status(200).json({
            status: "success",
            message: "Password reset successfully"
        });
    } catch (error) {
        next(error);
    }
};
