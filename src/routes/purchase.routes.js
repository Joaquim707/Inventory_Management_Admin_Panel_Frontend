import express from "express";
import { createPurchase, getAllPurchases } from "../controllers/purchase.controller.js";
import { protect, restrictTo } from "../middleware/auth.middleware.js";
import validate from "../middleware/validate.middleware.js";
import { purchaseSchema } from "../validations/inventory.validation.js";

const router = express.Router();

router.use(protect);

router.route("/")
    .get(getAllPurchases)
    .post(restrictTo("admin", "manager"), validate(purchaseSchema), createPurchase);

export default router;
