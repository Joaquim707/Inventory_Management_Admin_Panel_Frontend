import Inventory from "../models/Inventory.js";
import StockMovement from "../models/StockMovement.js";
import Product from "../models/Product.js";
import AppError from "../utils/AppError.js";
import mongoose from "mongoose";
import NotificationService from "./NotificationService.js";
import POService from "./POService.js";
import logger from "../utils/logger.js";

class InventoryService {
    /**
     * Update stock in a specific warehouse and log the movement
     */
    static async updateStock(productId, warehouseId, quantity, type, performedBy, reason = "", session = null, minStockLevel = null) {
        // 1. Find or Create Inventory record
        let inventory = await Inventory.findOne({ product: productId, warehouse: warehouseId }).session(session);

        if (!inventory) {
            inventory = new Inventory({
                product: productId,
                warehouse: warehouseId,
                quantity: 0,
                minStockLevel: minStockLevel || 5
            });
        } else if (minStockLevel !== null) {
            inventory.minStockLevel = minStockLevel;
        }

        // 2. Prevent negative stock for OUT/TRANSFER
        if (type === "OUT" || quantity < 0) {
            if (inventory.quantity + quantity < 0) {
                throw new AppError("Insufficient stock in this warehouse", 400);
            }
        }

        // 3. Update quantity
        inventory.quantity += quantity;
        await inventory.save({ session });

        // 4. Log Movement
        await StockMovement.create([{
            product: productId,
            warehouse: warehouseId,
            quantity,
            type,
            reason,
            performedBy
        }], { session });

        // 5. Trigger Automation (Async)
        // We don't block the stock update for notifications
        if (inventory.quantity <= inventory.minStockLevel) {
            this._triggerStockAutomation(productId, inventory.quantity, inventory.minStockLevel);
        }

        return inventory;
    }

    /**
     * Internal helper to trigger notifications and PO generation
     */
    static async _triggerStockAutomation(productId, currentStock, minStockLevel) {
        try {
            const product = await Product.findById(productId);
            if (!product) return;

            // Notify via Slack/Email
            await NotificationService.notifyLowStock(product.name, currentStock, minStockLevel);

            // Create/Update Draft Purchase Order
            // We order a default quantity of 10 for now
            await POService.createDraftPO(productId, 10);

            logger.info(`Stock automation triggered for ${product.name}`);
        } catch (error) {
            logger.error(`Stock automation error: ${error.message}`);
        }
    }

    /**
     * Move stock between warehouses
     */
    static async transferStock(productId, fromWarehouseId, toWarehouseId, quantity, performedBy, reason = "") {
        const session = await mongoose.startSession();
        session.startTransaction();

        try {
            // Out from source
            await this.updateStock(productId, fromWarehouseId, -quantity, "TRANSFER", performedBy, `Transfer to ${toWarehouseId}. ${reason}`, session);

            // In to destination
            await this.updateStock(productId, toWarehouseId, quantity, "TRANSFER", performedBy, `Transfer from ${fromWarehouseId}. ${reason}`, session);

            await session.commitTransaction();
        } catch (error) {
            await session.abortTransaction();
            throw error;
        } finally {
            session.endSession();
        }
    }

    /**
     * Get stock levels for a specific warehouse
     */
    static async getWarehouseInventory(warehouseId) {
        return await Inventory.find({ warehouse: warehouseId })
            .populate("product", "name sku price")
            .populate("warehouse", "name location");
    }

    /**
     * Get all stock levels for a product across warehouses
     */
    static async getProductInventory(productId) {
        return await Inventory.find({ product: productId })
            .populate("warehouse", "name location");
    }

    /**
     * Manually adjust stock levels in a specific warehouse
     */
    static async adjustStock(productId, warehouseId, quantity, reason, performedBy) {
        return await this.updateStock(
            productId,
            warehouseId,
            quantity,
            "ADJUSTMENT",
            performedBy,
            reason
        );
    }
}

export default InventoryService;
