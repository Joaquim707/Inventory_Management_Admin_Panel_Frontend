import express from "express";
import { createPurchase } from "../controllers/purchase.controller.js";
import { protect, restrictTo } from "../middleware/auth.middleware.js";
import validate from "../middleware/validate.middleware.js";
import { purchaseSchema } from "../validations/inventory.validation.js";

const router = express.Router();

router.post("/", protect, restrictTo("admin", "manager"), validate(purchaseSchema), createPurchase);

export default router;
