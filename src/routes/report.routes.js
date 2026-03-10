import express from "express";
import {
    getInventoryValuation,
    getLowStockReport,
    getSalesSummary,
    getPurchaseSummary
} from "../controllers/report.controller.js";
import { protect, restrictTo } from "../middleware/auth.middleware.js";

const router = express.Router();

// All reports are protected and restricted to Admin
router.use(protect);
router.use(restrictTo("admin"));

router.get("/valuation", getInventoryValuation);
router.get("/low-stock", getLowStockReport);
router.get("/sales", getSalesSummary);
router.get("/purchases", getPurchaseSummary);

export default router;
