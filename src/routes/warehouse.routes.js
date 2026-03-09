import express from "express";
import {
    createWarehouse,
    getAllWarehouses,
    getWarehouse,
    updateWarehouse,
    deleteWarehouse
} from "../controllers/warehouse.controller.js";
import { protect, restrictTo } from "../middleware/auth.middleware.js";
import validate from "../middleware/validate.middleware.js";
import { warehouseSchema, updateWarehouseSchema } from "../validations/warehouse.validation.js";

const router = express.Router();

router.use(protect);

router.route("/")
    .get(getAllWarehouses)
    .post(restrictTo("admin", "manager"), validate(warehouseSchema), createWarehouse);

router.route("/:id")
    .get(getWarehouse)
    .patch(restrictTo("admin", "manager"), validate(updateWarehouseSchema), updateWarehouse)
    .delete(restrictTo("admin"), deleteWarehouse);

export default router;
