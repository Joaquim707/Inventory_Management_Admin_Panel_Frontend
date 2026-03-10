import mongoose from "mongoose";
import Product from "../models/Product.js";
import Purchase from "../models/Purchase.js";
import AppError from "../utils/AppError.js";
import logger from "../utils/logger.js";

import InventoryService from "./InventoryService.js";
import Supplier from "../models/Supplier.js";
import { getFinancialYearRange } from "../utils/dateUtils.js";
import { getPaginationOptions, getPaginationMetadata } from "../utils/pagination.utils.js";

class PurchaseService {
    static async createPurchase(purchaseData) {
        const session = await mongoose.startSession();
        session.startTransaction();

        try {
            const { supplier, items, invoiceNumber, warehouseId, shippingCharges = 0, taxAmount = 0, otherCharges = 0 } = purchaseData;

            if (!warehouseId) {
                throw new AppError("Warehouse ID is required for purchases", 400);
            }

            // Fetch supplier to get name for the logging/audit trail
            const supplierDoc = await Supplier.findById(supplier).session(session);
            if (!supplierDoc) {
                throw new AppError("Supplier not found", 404);
            }

            let totalAmount = 0;
            const extraCharges = shippingCharges + taxAmount + otherCharges;

            // Calculate total base cost to distribute extra charges proportionally
            const totalBaseCost = items.reduce((sum, item) => sum + (item.quantity * item.costPrice), 0);

            const itemResults = [];

            for (const item of items) {
                const product = await Product.findById(item.product).session(session);
                if (!product) {
                    throw new AppError(`Product with ID ${item.product} not found`, 404);
                }

                // Landed Cost for this item: Base Cost + Proportional share of extra charges
                const itemBaseTotal = item.quantity * item.costPrice;
                const itemShareOfCharges = totalBaseCost > 0 ? (itemBaseTotal / totalBaseCost) * extraCharges : 0;
                const itemLandedTotal = itemBaseTotal + itemShareOfCharges;
                const itemLandedCostPerUnit = itemLandedTotal / item.quantity;

                // 🧠 Weighted Average Costing (WAC) Logic using Landed Cost
                const oldStock = product.currentStock || 0;
                const oldCost = product.costPrice || 0;
                const newStockInitial = oldStock + item.quantity;

                let newAverageCost;
                if (oldStock <= 0) {
                    newAverageCost = itemLandedCostPerUnit;
                } else {
                    const totalOldValue = oldStock * oldCost;
                    const totalNewValue = itemLandedTotal;
                    newAverageCost = (totalOldValue + totalNewValue) / newStockInitial;
                }

                // Update product cost (Global)
                product.costPrice = Number(newAverageCost.toFixed(2));
                await product.save({ session });

                // ⚡ NEW: Update Inventory per Warehouse and Log Movement
                await InventoryService.updateStock(
                    product._id,
                    warehouseId,
                    item.quantity,
                    "IN",
                    purchaseData.performedBy || null,
                    `Purchase from ${supplierDoc.name}. Invoice: ${invoiceNumber || 'N/A'}`,
                    session
                );

                totalAmount += item.quantity * item.costPrice;

                itemResults.push({
                    product: product._id,
                    quantity: item.quantity,
                    costPrice: item.costPrice,
                    landedCost: Number(itemLandedCostPerUnit.toFixed(2))
                });
            }

            const purchase = await Purchase.create([{
                supplier,
                items: itemResults,
                totalAmount,
                shippingCharges,
                taxAmount,
                otherCharges,
                landedTotalAmount: totalAmount + extraCharges,
                invoiceNumber,
            }], { session });

            await session.commitTransaction();
            logger.info(`Purchase created successfully: ${purchase[0]._id}`);
            return purchase[0];
        } catch (error) {
            await session.abortTransaction();
            logger.error(`Purchase creation failed: ${error.message}`);
            throw error;
        } finally {
            session.endSession();
        }
    }

    static async getAllPurchases(userRole, query = {}) {
        const { page, limit, skip } = getPaginationOptions(query);
        const { search } = query;

        let filter = {};
        if (userRole !== "admin") {
            const { start, end } = getFinancialYearRange();
            filter.createdAt = { $gte: start, $lte: end };
        }

        if (search) {
            filter.invoiceNumber = { $regex: search, $options: "i" };
        }

        const total = await Purchase.countDocuments(filter);
        let queryBuilder = Purchase.find(filter)
            .populate("supplier", "name")
            .populate("items.product", "name sku")
            .sort({ createdAt: -1 });

        if (limit > 0) {
            queryBuilder = queryBuilder.skip(skip).limit(limit);
        }

        const purchases = await queryBuilder;

        return {
            purchases,
            pagination: getPaginationMetadata(total, page, limit)
        };
    }
}

export default PurchaseService;
