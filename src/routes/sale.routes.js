import express from "express";
import { createSale, getAllSales } from "../controllers/sale.controller.js";
import { protect } from "../middleware/auth.middleware.js";
import validate from "../middleware/validate.middleware.js";
import { saleSchema } from "../validations/inventory.validation.js";

const router = express.Router();

router.post("/", protect, validate(saleSchema), createSale);
router.get("/", protect, getAllSales);

export default router;
