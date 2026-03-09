import express from "express";
import { protect, restrictTo } from "../middleware/auth.middleware.js";
import { getWarehouseInventory, adjustStock, transferStock } from "../controllers/inventory.controller.js";

const router = express.Router();

router.use(protect);

router.get("/warehouse/:warehouseId", getWarehouseInventory);
router.post("/adjust", restrictTo("admin", "manager"), adjustStock);
router.post("/transfer", restrictTo("admin", "manager"), transferStock);

export default router;