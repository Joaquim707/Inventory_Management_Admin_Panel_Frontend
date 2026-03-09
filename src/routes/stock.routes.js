import express from "express";
import StockMovement from "../models/StockMovement.js";
import { protect } from "../middleware/auth.middleware.js";

const router = express.Router();

router.get("/", protect, async (req, res) => {
    const movements = await StockMovement.find()
        .populate("product", "name sku")
        .populate("warehouse", "name")
        .populate("performedBy", "name")
        .sort({ createdAt: -1 });
    res.json({
        status: "success",
        count: movements.length,
        data: movements
    });
});

export default router;
