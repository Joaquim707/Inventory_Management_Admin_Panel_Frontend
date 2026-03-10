import Product from "../models/Product.js";
import Category from "../models/Categories.js";
import Supplier from "../models/Supplier.js";
import Warehouse from "../models/Warehouse.js";
import InventoryService from "./InventoryService.js";
import Inventory from "../models/Inventory.js";
import AppError from "../utils/AppError.js";
import mongoose from "mongoose";
import { getPaginationOptions, getPaginationMetadata } from "../utils/pagination.utils.js";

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
        const { page, limit, skip } = getPaginationOptions(query);
        const { search, category, warehouse, sortBy, order } = query;

        const filter = { isActive: { $ne: false } };

        if (search) {
            filter.$or = [
                { name: { $regex: search, $options: "i" } },
                { sku: { $regex: search, $options: "i" } },
                { brand: { $regex: search, $options: "i" } },
                { modelNumber: { $regex: search, $options: "i" } }
            ];
        }

        if (category && mongoose.Types.ObjectId.isValid(category)) {
            filter.category = category;
        }

        if (warehouse && mongoose.Types.ObjectId.isValid(warehouse)) {
            filter.warehouse = warehouse;
        }

        const total = await Product.countDocuments(filter);

        let queryBuilder = Product.find(filter)
            .populate("category", "name")
            .populate("supplier", "name")
            .populate("warehouse", "name location");

        const sort = {};
        if (sortBy) {
            sort[sortBy] = order === "desc" ? -1 : 1;
        } else {
            sort.createdAt = -1;
        }
        queryBuilder = queryBuilder.sort(sort);

        if (limit > 0) {
            queryBuilder = queryBuilder.skip(skip).limit(limit);
        }

        const products = await queryBuilder.lean();

        // Add currentStock to each product
        const productsWithStock = await Promise.all(products.map(async (product) => {
            const inventoryFilter = { product: product._id };
            if (warehouse && mongoose.Types.ObjectId.isValid(warehouse)) {
                inventoryFilter.warehouse = warehouse;
            }

            const inventoryItems = await Inventory.find(inventoryFilter);
            const currentStock = inventoryItems.reduce((acc, item) => acc + (item.quantity || 0), 0);
            const warehouseMinStock = inventoryItems.length > 0 ? inventoryItems[0].minStockLevel : product.minStockLevel || 5;

            return {
                ...product,
                currentStock,
                warehouseMinStock
            };
        }));

        return {
            products: productsWithStock,
            pagination: getPaginationMetadata(total, page, limit)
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

        const { page: pageNum, limit: limitNum, skip } = getPaginationOptions(query);

        const countPipeline = [...pipeline, { $count: "total" }];
        pipeline.push({ $sort: { quantity: 1 } });
        pipeline.push({ $skip: skip });
        pipeline.push({ $limit: limitNum });

        const [alerts, totalResult] = await Promise.all([
            Inventory.aggregate(pipeline),
            Inventory.aggregate(countPipeline)
        ]);

        const total = totalResult.length > 0 ? totalResult[0].total : 0;

        return {
            alerts,
            pagination: getPaginationMetadata(total, pageNum, limitNum)
        };
    }
}

export default ProductService;
