import PurchaseService from "../services/PurchaseService.js";
import logger from "../utils/logger.js";

export const createPurchase = async (req, res, next) => {
    try {
        const purchase = await PurchaseService.createPurchase({
            ...req.body,
            performedBy: req.user.id
        });
        res.status(201).json({
            status: "success",
            data: purchase
        });
    } catch (error) {
        next(error);
    }
};


export const getAllPurchases = async (req, res, next) => {
    try {
        const result = await PurchaseService.getAllPurchases(req.user.role, req.query);
        res.status(200).json({
            status: "success",
            data: result
        });
    } catch (error) {
        next(error);
    }
};

export const stockIn = async (req, res, next) => {
    try {
        const { productId, warehouseId, quantity } = req.body;

        const inventory = await Inventory.findOneAndUpdate(
            { product: productId, warehouse: warehouseId },
            { $inc: { quantity: quantity } },
            { new: true, upsert: true }
        );

        res.json(inventory);
    } catch (err) {
        next(err);
    }
};