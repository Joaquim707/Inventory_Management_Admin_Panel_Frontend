import mongoose from "mongoose";
import Product from "../models/Product.js";
import Sale from "../models/Sale.js";
import AppError from "../utils/AppError.js";
import logger from "../utils/logger.js";

import InventoryService from "./InventoryService.js";
import ServiceService from "./ServiceService.js";

class SaleService {
    static async createSale(saleData) {
        const session = await mongoose.startSession();
        session.startTransaction();

        try {
            const { items, paymentMethod, warehouseId, performedBy, customerInfo, financeDetails } = saleData;

            if (!warehouseId) {
                throw new AppError("Warehouse ID is required for sales", 400);
            }

            let totalAmount = 0;
            const itemResults = [];

            for (const item of items) {
                const product = await Product.findById(item.product).session(session);
                if (!product) {
                    throw new AppError(`Product with ID ${item.product} not found`, 404);
                }

                // Update Inventory per Warehouse and Log Movement
                await InventoryService.updateStock(
                    product._id,
                    warehouseId,
                    -item.quantity,
                    "OUT",
                    performedBy || null,
                    `Sale transaction. Method: ${paymentMethod}`,
                    session
                );

                // Calculate Warranty Expiry
                let warrantyExpiry = null;
                if (product.warranty && product.warranty.months > 0) {
                    warrantyExpiry = new Date();
                    warrantyExpiry.setMonth(warrantyExpiry.getMonth() + product.warranty.months);
                }

                totalAmount += item.quantity * item.price;

                itemResults.push({
                    product: product._id,
                    quantity: item.quantity,
                    price: item.price,
                    serialNumber: item.serialNumber || null,
                    warrantyExpiry
                });
            }

            const invoiceNumber = `INV-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

            const sale = await Sale.create([{
                items: itemResults,
                totalAmount,
                paymentMethod,
                warehouse: warehouseId,
                customerInfo,
                financeDetails,
                invoiceNumber
            }], { session });

            await session.commitTransaction();

            // Trigger Post-Sale Services (Async-ish)
            ServiceService.createRequestsFromSale(sale[0]._id);

            logger.info(`Sale created successfully: ${sale[0]._id}`);
            return sale[0];
        } catch (error) {
            await session.abortTransaction();
            logger.error(`Sale creation failed: ${error.message}`);
            throw error;
        } finally {
            session.endSession();
        }
    }
}

export default SaleService;
