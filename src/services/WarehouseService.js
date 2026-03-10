import Warehouse from "../models/Warehouse.js";
import AppError from "../utils/AppError.js";
import { getPaginationOptions, getPaginationMetadata } from "../utils/pagination.utils.js";

class WarehouseService {
    static async createWarehouse(data) {
        return await Warehouse.create(data);
    }

    static async getAllWarehouses(query = {}) {
        const { page, limit, skip } = getPaginationOptions(query);
        const { search } = query;

        const filter = { active: true };
        if (search) {
            filter.name = { $regex: search, $options: "i" };
        }

        const total = await Warehouse.countDocuments(filter);
        let queryBuilder = Warehouse.find(filter).sort({ name: 1 });

        if (limit > 0) {
            queryBuilder = queryBuilder.skip(skip).limit(limit);
        }

        const warehouses = await queryBuilder;

        return {
            warehouses,
            pagination: getPaginationMetadata(total, page, limit),
        };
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
