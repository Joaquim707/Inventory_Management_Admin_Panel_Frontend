import express from "express";
import {
    getDashboardKPIs,
    getSalesTrend,
    getRevenueByPayment,
    getTopProducts,
    getFinancingReport,
    getStockoutPredictions,
    getABCAnalysis,
} from "../controllers/analytics.controller.js";

import { protect, restrictTo } from "../middleware/auth.middleware.js";
import validate from "../middleware/validate.middleware.js";
import { kpiQuerySchema, topProductsQuerySchema } from "../validations/analytics.validation.js";

const router = express.Router();

// All analytics routes are protected and restricted to admin/manager
router.use(protect);
router.use(restrictTo("admin", "manager"));

router.get("/kpis", validate(kpiQuerySchema), getDashboardKPIs);
router.get("/sales-trend", getSalesTrend);
router.get("/payment-stats", getRevenueByPayment);
router.get("/financing", getFinancingReport);
router.get("/top-products", validate(topProductsQuerySchema), getTopProducts);
router.get("/stockouts", getStockoutPredictions);
router.get("/abc-analysis", getABCAnalysis);

export default router;