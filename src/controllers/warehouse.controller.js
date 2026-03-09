import WarehouseService from "../services/WarehouseService.js";

export const createWarehouse = async (req, res, next) => {
    try {
        const warehouse = await WarehouseService.createWarehouse(req.body);
        res.status(201).json({ status: "success", data: warehouse });
    } catch (err) {
        next(err);
    }
};

export const getAllWarehouses = async (req, res, next) => {
    try {
        const warehouses = await WarehouseService.getAllWarehouses();
        res.status(200).json({ status: "success", count: warehouses.length, data: warehouses });
    } catch (err) {
        next(err);
    }
};

export const getWarehouse = async (req, res, next) => {
    try {
        const warehouse = await WarehouseService.getWarehouseById(req.params.id);
        res.status(200).json({ status: "success", data: warehouse });
    } catch (err) {
        next(err);
    }
};

export const updateWarehouse = async (req, res, next) => {
    try {
        const warehouse = await WarehouseService.updateWarehouse(req.params.id, req.body);
        res.status(200).json({ status: "success", data: warehouse });
    } catch (err) {
        next(err);
    }
};

export const deleteWarehouse = async (req, res, next) => {
    try {
        await WarehouseService.deleteWarehouse(req.params.id);
        res.status(204).json({ status: "success", data: null });
    } catch (err) {
        next(err);
    }
};
