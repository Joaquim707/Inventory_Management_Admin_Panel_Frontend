import SupplierService from "../services/SupplierService.js";

export const createSupplier = async (req, res, next) => {
    try {
        const supplier = await SupplierService.createSupplier(req.body);
        res.status(201).json({ status: "success", data: supplier });
    } catch (err) {
        next(err);
    }
};

export const getAllSuppliers = async (req, res, next) => {
    try {
        const suppliers = await SupplierService.getAllSuppliers();
        res.status(200).json({ status: "success", count: suppliers.length, data: suppliers });
    } catch (err) {
        next(err);
    }
};

export const getSupplier = async (req, res, next) => {
    try {
        const supplier = await SupplierService.getSupplierById(req.params.id);
        res.status(200).json({ status: "success", data: supplier });
    } catch (err) {
        next(err);
    }
};

export const updateSupplier = async (req, res, next) => {
    try {
        const supplier = await SupplierService.updateSupplier(req.params.id, req.body);
        res.status(200).json({ status: "success", data: supplier });
    } catch (err) {
        next(err);
    }
};

export const deleteSupplier = async (req, res, next) => {
    try {
        await SupplierService.deleteSupplier(req.params.id);
        res.status(204).json({ status: "success", data: null });
    } catch (err) {
        next(err);
    }
};
