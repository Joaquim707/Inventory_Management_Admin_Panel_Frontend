import express from "express";
import {
    getUsers,
    createUser,
    updateUser,
    deleteUser,
    resetPassword
} from "../controllers/user.controller.js";
import { protect, restrictTo } from "../middleware/auth.middleware.js";

const router = express.Router();

// All user management routes are protected and restricted to admin
router.use(protect);
router.use(restrictTo("admin"));

router.get("/", getUsers);
router.post("/", createUser);
router.put("/:id", updateUser);
router.delete("/:id", deleteUser);

// Password reset is for admin
router.put("/:id/reset-password", restrictTo("admin"), resetPassword);

export default router;
