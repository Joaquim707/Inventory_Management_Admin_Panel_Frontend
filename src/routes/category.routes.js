import express from "express";
import {
    createCategory,
    getAllCategories,
    getCategory,
    updateCategory,
    deleteCategory
} from "../controllers/category.controller.js";
import { protect, restrictTo } from "../middleware/auth.middleware.js";

const router = express.Router();

router.route("/")
    .get(getAllCategories)
    .post(protect, restrictTo("admin", "manager"), createCategory);

router.route("/:id")
    .get(getCategory)
    .patch(protect, restrictTo("admin", "manager"), updateCategory)
    .delete(protect, restrictTo("admin"), deleteCategory);

export default router;
