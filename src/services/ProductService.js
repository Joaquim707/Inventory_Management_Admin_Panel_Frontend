import Product from "../models/Product.js";
import Category from "../models/Categories.js";
import Supplier from "../models/Supplier.js";
import Warehouse from "../models/Warehouse.js";
import InventoryService from "./InventoryService.js";
import AppError from "../utils/AppError.js";
import mongoose from "mongoose";

class ProductService {
    static async createProduct(productData, userId) {
        const { category, supplier, warehouse, quantity } = productData;

        // Check if category exists
        const categoryExists = await Category.findById(category);
        if (!categoryExists) {
            throw new AppError("Category not found", 404);
        }

        // Check if supplier exists if provided
        if (supplier) {
            const supplierExists = await Supplier.findById(supplier);
            if (!supplierExists) {
                throw new AppError("Supplier not found", 404);
            }
        }

        // Check if warehouse exists if provided
        if (warehouse) {
            const warehouseExists = await Warehouse.findById(warehouse);
            if (!warehouseExists) {
                throw new AppError("Warehouse not found", 404);
            }
        }

        const session = await mongoose.startSession();
        session.startTransaction();

        try {
            const product = await Product.create([productData], { session });
            const productDoc = product[0];

            if ((quantity && quantity > 0) || productData.minStockLevel) {
                await InventoryService.updateStock(
                    productDoc._id,
                    warehouse,
                    quantity || 0,
                    "IN",
                    userId,
                    "Initial stock creation",
                    session,
                    productData.minStockLevel
                );
            }

            await session.commitTransaction();
            return productDoc;
        } catch (error) {
            await session.abortTransaction();
            throw error;
        } finally {
            session.endSession();
        }
    }

    static async getProductById(id) {
        const product = await Product.findById(id)
            .populate("category", "name")
            .populate("supplier", "name")
            .populate("warehouse", "name location");
        if (!product) {
            throw new AppError("Product not found", 404);
        }
        return product;
    }

    static async updateProduct(id, updateData) {
        if (updateData.category) {
            const categoryExists = await Category.findById(updateData.category);
            if (!categoryExists) {
                throw new AppError("Category not found", 404);
            }
        }

        if (updateData.supplier) {
            const supplierExists = await Supplier.findById(updateData.supplier);
            if (!supplierExists) {
                throw new AppError("Supplier not found", 404);
            }
        }

        if (updateData.warehouse) {
            const warehouseExists = await Warehouse.findById(updateData.warehouse);
            if (!warehouseExists) {
                throw new AppError("Warehouse not found", 404);
            }
        }

        const product = await Product.findByIdAndUpdate(id, updateData, {
            new: true,
            runValidators: true
        });

        if (!product) {
            throw new AppError("Product not found", 404);
        }

        return product;
    }

    static async deleteProduct(id) {
        const product = await Product.findByIdAndUpdate(id, { isActive: false }, { new: true });
        if (!product) {
            throw new AppError("Product not found", 404);
        }
        return product;
    }

    static async getAllProducts(query) {
        const { search, category, sortBy, order, page, limit } = query;

        const pipeline = [];

        // 1. Initial Match
        const match = { isActive: { $ne: false } };
        if (search) {
            match.$text = { $search: search };
        }
        if (category) {
            match.category = new mongoose.Types.ObjectId(category);
        }
        pipeline.push({ $match: match });

        // 2. Lookup Inventory for stock calculation
        pipeline.push({
            $lookup: {
                from: "inventories",
                localField: "_id",
                foreignField: "product",
                as: "inventoryItems"
            }
        });

        // 3. Add currentStock field
        pipeline.push({
            $addFields: {
                currentStock: { $sum: "$inventoryItems.quantity" }
            }
        });

        // 4. Cleanup inventory lookup if not needed in full
        pipeline.push({ $project: { inventoryItems: 0 } });

        // 5. Populate Category, Supplier, Warehouse
        pipeline.push({
            $lookup: { from: "categories", localField: "category", foreignField: "_id", as: "category" }
        });
        pipeline.push({ $unwind: { path: "$category", preserveNullAndEmptyArrays: true } });

        pipeline.push({
            $lookup: { from: "suppliers", localField: "supplier", foreignField: "_id", as: "supplier" }
        });
        pipeline.push({ $unwind: { path: "$supplier", preserveNullAndEmptyArrays: true } });

        pipeline.push({
            $lookup: { from: "warehouses", localField: "warehouse", foreignField: "_id", as: "warehouse" }
        });
        pipeline.push({ $unwind: { path: "$warehouse", preserveNullAndEmptyArrays: true } });

        // 6. Sort
        const sort = {};
        if (sortBy) {
            sort[sortBy] = order === "desc" ? -1 : 1;
        } else {
            sort.createdAt = -1;
        }
        pipeline.push({ $sort: sort });

        // 7. Pagination
        const pageNum = parseInt(page) || 1;
        const limitNum = parseInt(limit) || 10;
        const skip = (pageNum - 1) * limitNum;

        // Clone pipeline for count
        const countPipeline = [...pipeline, { $count: "total" }];

        pipeline.push({ $skip: skip });
        pipeline.push({ $limit: limitNum });

        const [products, totalResult] = await Promise.all([
            Product.aggregate(pipeline),
            Product.aggregate(countPipeline)
        ]);

        const total = totalResult.length > 0 ? totalResult[0].total : 0;

        return {
            products,
            pagination: {
                total,
                page: pageNum,
                pages: Math.ceil(total / limitNum),
                limit: limitNum
            }
        };
    }

    static async getStockValuation() {
        const pipeline = [
            { $match: { isActive: { $ne: false } } },
            {
                $lookup: {
                    from: "inventories",
                    localField: "_id",
                    foreignField: "product",
                    as: "inventoryItems"
                }
            },
            {
                $addFields: {
                    currentStock: { $sum: "$inventoryItems.quantity" }
                }
            }
        ];

        const products = await Product.aggregate(pipeline);

        const valuation = products.reduce((acc, product) => {
            const productValue = (product.currentStock || 0) * (product.costPrice || 0);
            return acc + productValue;
        }, 0);

        const stats = products.map(p => ({
            name: p.name,
            sku: p.sku,
            stock: p.currentStock || 0,
            avgCost: p.costPrice || 0,
            value: Number(((p.currentStock || 0) * (p.costPrice || 0)).toFixed(2))
        }));

        return {
            totalValuation: Number(valuation.toFixed(2)),
            productCount: products.length,
            details: stats
        };
    }

    static async getLowStockProducts(query) {
        const { category, page, limit } = query;

        const pipeline = [
            {
                $match: {
                    $expr: { $lte: ["$quantity", "$minStockLevel"] }
                }
            },
            {
                $lookup: {
                    from: "products",
                    localField: "product",
                    foreignField: "_id",
                    as: "product"
                }
            },
            { $unwind: "$product" },
            { $match: { "product.isActive": { $ne: false } } }
        ];

        if (category) {
            pipeline.push({ $match: { "product.category": new mongoose.Types.ObjectId(category) } });
        }

        pipeline.push({
            $lookup: { from: "categories", localField: "product.category", foreignField: "_id", as: "product.category" }
        });
        pipeline.push({ $unwind: { path: "$product.category", preserveNullAndEmptyArrays: true } });

        pipeline.push({
            $lookup: { from: "warehouses", localField: "warehouse", foreignField: "_id", as: "warehouse" }
        });
        pipeline.push({ $unwind: { path: "$warehouse", preserveNullAndEmptyArrays: true } });

        const pageNum = parseInt(page) || 1;
        const limitNum = parseInt(limit) || 10;
        const skip = (pageNum - 1) * limitNum;

        const countPipeline = [...pipeline, { $count: "total" }];
        pipeline.push({ $sort: { quantity: 1 } });
        pipeline.push({ $skip: skip });
        pipeline.push({ $limit: limitNum });

        const [alerts, totalResult] = await Promise.all([
            mongoose.model("Inventory").aggregate(pipeline),
            mongoose.model("Inventory").aggregate(countPipeline)
        ]);

        const total = totalResult.length > 0 ? totalResult[0].total : 0;

        return {
            alerts,
            pagination: {
                total,
                page: pageNum,
                pages: Math.ceil(total / limitNum),
                limit: limitNum
            }
        };
    }
}

export default ProductService;
