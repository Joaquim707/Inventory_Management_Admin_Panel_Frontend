import express from "express";
import { createSale } from "../controllers/sale.controller.js";
import { protect } from "../middleware/auth.middleware.js";
import validate from "../middleware/validate.middleware.js";
import { saleSchema } from "../validations/inventory.validation.js";

const router = express.Router();

router.post("/", protect, validate(saleSchema), createSale);

export default router;
