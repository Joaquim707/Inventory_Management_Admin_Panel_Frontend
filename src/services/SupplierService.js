import Supplier from "../models/Supplier.js";
import AppError from "../utils/AppError.js";

class SupplierService {
    static async createSupplier(data) {
        return await Supplier.create(data);
    }

    static async getAllSuppliers() {
        return await Supplier.find();
    }

    static async getSupplierById(id) {
        const supplier = await Supplier.findById(id);
        if (!supplier) throw new AppError("Supplier not found", 404);
        return supplier;
    }

    static async updateSupplier(id, data) {
        const supplier = await Supplier.findByIdAndUpdate(id, data, { new: true, runValidators: true });
        if (!supplier) throw new AppError("Supplier not found", 404);
        return supplier;
    }

    static async deleteSupplier(id) {
        const supplier = await Supplier.findByIdAndUpdate(id, { active: false }, { new: true });
        if (!supplier) throw new AppError("Supplier not found", 404);
        return supplier;
    }
}

export default SupplierService;
