import Warehouse from "../models/Warehouse.js";
import AppError from "../utils/AppError.js";

class WarehouseService {
    static async createWarehouse(data) {
        return await Warehouse.create(data);
    }

    static async getAllWarehouses() {
        return await Warehouse.find({ active: true });
    }

    static async getWarehouseById(id) {
        const warehouse = await Warehouse.findById(id);
        if (!warehouse) throw new AppError("Warehouse not found", 404);
        return warehouse;
    }

    static async updateWarehouse(id, data) {
        const warehouse = await Warehouse.findByIdAndUpdate(id, data, { new: true, runValidators: true });
        if (!warehouse) throw new AppError("Warehouse not found", 404);
        return warehouse;
    }

    static async deleteWarehouse(id) {
        // Soft delete
        const warehouse = await Warehouse.findByIdAndUpdate(id, { active: false }, { new: true });
        if (!warehouse) throw new AppError("Warehouse not found", 404);
        return warehouse;
    }
}

export default WarehouseService;
