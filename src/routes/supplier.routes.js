import express from "express";
import {
    createSupplier,
    getAllSuppliers,
    getSupplier,
    updateSupplier,
    deleteSupplier
} from "../controllers/supplier.controller.js";
import { protect, restrictTo } from "../middleware/auth.middleware.js";
import validate from "../middleware/validate.middleware.js";
import { supplierSchema, updateSupplierSchema } from "../validations/supplier.validation.js";

const router = express.Router();

router.use(protect);

router.route("/")
    .get(getAllSuppliers)
    .post(restrictTo("admin", "manager"), validate(supplierSchema), createSupplier);

router.route("/:id")
    .get(getSupplier)
    .patch(restrictTo("admin", "manager"), validate(updateSupplierSchema), updateSupplier)
    .delete(restrictTo("admin"), deleteSupplier);

export default router;