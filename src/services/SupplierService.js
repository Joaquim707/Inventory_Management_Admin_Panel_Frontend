import Supplier from "../models/Supplier.js";
import AppError from "../utils/AppError.js";
import { getPaginationOptions, getPaginationMetadata } from "../utils/pagination.utils.js";

class SupplierService {
    static async createSupplier(data) {
        const { name, email } = data;

        // Check if supplier with same name already exists
        const existingName = await Supplier.findOne({ name });
        if (existingName) {
            throw new AppError("Supplier with this name already exists", 400);
        }

        // Check if supplier with same email already exists (if email is provided)
        if (email && email.trim() !== "") {
            const existingEmail = await Supplier.findOne({ email });
            if (existingEmail) {
                throw new AppError("Supplier with this email already exists", 400);
            }
        }

        return await Supplier.create(data);
    }

    static async getAllSuppliers(query = {}) {
        const { page, limit, skip } = getPaginationOptions(query);
        const { search } = query;

        const filter = { active: true };
        if (search) {
            filter.name = { $regex: search, $options: "i" };
        }

        const total = await Supplier.countDocuments(filter);
        let queryBuilder = Supplier.find(filter).sort({ name: 1 });

        if (limit > 0) {
            queryBuilder = queryBuilder.skip(skip).limit(limit);
        }

        const suppliers = await queryBuilder;

        return {
            suppliers,
            pagination: getPaginationMetadata(total, page, limit),
        };
    }

    static async getSupplierById(id) {
        const supplier = await Supplier.findById(id);
        if (!supplier) throw new AppError("Supplier not found", 404);
        return supplier;
    }

    static async updateSupplier(id, data) {
        const { name, email } = data;

        // Check if supplier with same name already exists (excluding current supplier)
        if (name) {
            const existingName = await Supplier.findOne({ name, _id: { $ne: id } });
            if (existingName) {
                throw new AppError("Another supplier with this name already exists", 400);
            }
        }

        // Check if supplier with same email already exists (if email is provided, excluding current supplier)
        if (email && email.trim() !== "") {
            const existingEmail = await Supplier.findOne({ email, _id: { $ne: id } });
            if (existingEmail) {
                throw new AppError("Another supplier with this email already exists", 400);
            }
        }

        const supplier = await Supplier.findByIdAndUpdate(id, data, { new: true, runValidators: true });
        if (!supplier) throw new AppError("Supplier not found", 404);
        return supplier;
    }

    static async deleteSupplier(id) {
        const supplier = await Supplier.findById(id);
        if (!supplier) throw new AppError("Supplier not found", 404);

        if (supplier.active) {
            // Soft delete: set active to false
            supplier.active = false;
            await supplier.save();
            return supplier;
        } else {
            // Hard delete: permanently remove from database
            await Supplier.findByIdAndDelete(id);
            return null;
        }
    }
}

export default SupplierService;
