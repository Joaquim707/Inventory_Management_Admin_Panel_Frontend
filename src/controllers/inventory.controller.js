import InventoryService from "../services/InventoryService.js";

export const getWarehouseInventory = async (req, res, next) => {
    try {
        const { warehouseId } = req.params;
        const inventory = await InventoryService.getWarehouseInventory(warehouseId);

        res.status(200).json({
            status: "success",
            count: inventory.length,
            data: inventory,
        });
    } catch (err) {
        next(err);
    }
};

export const adjustStock = async (req, res, next) => {
    try {
        const { productId, warehouseId, quantity, reason } = req.body;
        const inventory = await InventoryService.adjustStock(
            productId,
            warehouseId,
            quantity,
            reason,
            req.user.id
        );

        res.status(200).json({
            status: "success",
            data: inventory
        });
    } catch (err) {
        next(err);
    }
};

export const transferStock = async (req, res, next) => {
    try {
        const { productId, fromWarehouseId, toWarehouseId, quantity, reason } = req.body;

        await InventoryService.transferStock(
            productId,
            fromWarehouseId,
            toWarehouseId,
            quantity,
            req.user.id,
            reason
        );

        res.status(200).json({
            status: "success",
            message: "Stock transferred successfully"
        });
    } catch (err) {
        next(err);
    }
};