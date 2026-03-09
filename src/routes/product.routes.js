import express from "express";
import {
    getAllProducts,
    getProduct,
    createProduct,
    updateProduct,
    deleteProduct,
    getStockValuation,
    getLowStockProducts,
    getProductBarcode
} from "../controllers/product.controller.js";
import { protect, restrictTo } from "../middleware/auth.middleware.js";
import validate from "../middleware/validate.middleware.js";
import { lowStockQuerySchema, productSchema } from "../validations/inventory.validation.js";

const router = express.Router();

router.route("/")
    .get(getAllProducts)
    .post(protect, restrictTo("admin", "manager"), validate(productSchema), createProduct);

router.get("/low-stock", protect, validate(lowStockQuerySchema), getLowStockProducts);
router.get("/valuation", protect, restrictTo("admin", "manager"), getStockValuation);
router.get("/:id/barcode", protect, getProductBarcode);

router.route("/:id")
    .get(getProduct)
    .patch(protect, restrictTo("admin", "manager"), updateProduct)
    .delete(protect, restrictTo("admin"), deleteProduct);

export default router;
