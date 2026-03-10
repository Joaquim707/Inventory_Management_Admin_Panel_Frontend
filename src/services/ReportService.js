import Inventory from "../models/Inventory.js";
import Sale from "../models/Sale.js";
import Purchase from "../models/Purchase.js";
import { getFinancialYearRange } from "../utils/dateUtils.js";

class ReportService {
    /**
     * Calculates total inventory valuation grouped by warehouse
     * Join Inventory with Product to multiply (quantity * costPrice)
     */
    static async getInventoryValuation() {
        const valuation = await Inventory.aggregate([
            // Lookup product to get cost price
            {
                $lookup: {
                    from: "products",
                    localField: "product",
                    foreignField: "_id",
                    as: "productDetails"
                }
            },
            { $unwind: "$productDetails" },
            // Lookup warehouse to get name
            {
                $lookup: {
                    from: "warehouses",
                    localField: "warehouse",
                    foreignField: "_id",
                    as: "warehouseDetails"
                }
            },
            { $unwind: "$warehouseDetails" },
            // Calculate value per inventory item
            {
                $addFields: {
                    totalValue: { $multiply: ["$quantity", "$productDetails.costPrice"] }
                }
            },
            // Group by warehouse
            {
                $group: {
                    _id: "$warehouse",
                    warehouseName: { $first: "$warehouseDetails.name" },
                    totalItems: { $sum: "$quantity" },
                    totalValuation: { $sum: "$totalValue" },
                    products: {
                        $push: {
                            productId: "$product",
                            productName: "$productDetails.name",
                            sku: "$productDetails.sku",
                            quantity: "$quantity",
                            costPrice: "$productDetails.costPrice",
                            value: "$totalValue"
                        }
                    }
                }
            },
            { $sort: { totalValuation: -1 } }
        ]);

        // Calculate Grand Totals
        const grandTotal = valuation.reduce((acc, curr) => acc + curr.totalValuation, 0);
        const overallItems = valuation.reduce((acc, curr) => acc + curr.totalItems, 0);

        return {
            success: true,
            data: {
                warehouses: valuation,
                summary: {
                    totalValuation: grandTotal,
                    totalItems: overallItems
                }
            }
        };
    }

    /**
     * Gets all inventory items across all warehouses where quantity <= minStockLevel
     */
    static async getLowStock() {
        const lowStockItems = await Inventory.aggregate([
            // Match where quantity is less than or equal to minStockLevel
            {
                $match: {
                    $expr: { $lte: ["$quantity", "$minStockLevel"] }
                }
            },
            // Lookup product details
            {
                $lookup: {
                    from: "products",
                    localField: "product",
                    foreignField: "_id",
                    as: "productDetails"
                }
            },
            { $unwind: "$productDetails" },
            // Lookup warehouse details
            {
                $lookup: {
                    from: "warehouses",
                    localField: "warehouse",
                    foreignField: "_id",
                    as: "warehouseDetails"
                }
            },
            { $unwind: "$warehouseDetails" },
            {
                $project: {
                    _id: 1,
                    productId: "$product",
                    productName: "$productDetails.name",
                    sku: "$productDetails.sku",
                    warehouseId: "$warehouse",
                    warehouseName: "$warehouseDetails.name",
                    currentStock: "$quantity",
                    minStockLevel: 1,
                    deficit: { $subtract: ["$minStockLevel", "$quantity"] }
                }
            },
            { $sort: { deficit: -1 } } // Sort by those most under minStockLevel
        ]);

        return {
            success: true,
            count: lowStockItems.length,
            data: lowStockItems
        };
    }

    /**
     * Generates a summary of all sales within a date range
     */
    static async getSalesSummary(startDate, endDate, userRole) {
        let start = startDate ? new Date(startDate) : null;
        let end = endDate ? new Date(endDate) : null;

        if (userRole !== "admin") {
            const fy = getFinancialYearRange();
            if (!start || start < fy.start) start = fy.start;
            if (!end || end > fy.end) end = fy.end;
        }

        const query = {};
        if (start || end) {
            query.createdAt = {};
            if (start) query.createdAt.$gte = start;
            if (end) query.createdAt.$lte = end;
        }

        const sales = await Sale.aggregate([
            { $match: query },
            {
                $group: {
                    _id: null,
                    totalRevenue: { $sum: "$totalAmount" },
                    totalSales: { $sum: 1 },
                    itemsSold: {
                        $sum: {
                            $reduce: {
                                input: "$items",
                                initialValue: 0,
                                in: { $add: ["$$value", "$$this.quantity"] }
                            }
                        }
                    }
                }
            }
        ]);

        // Also get Daily breakdown
        const dailySales = await Sale.aggregate([
            { $match: query },
            {
                $group: {
                    _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
                    revenue: { $sum: "$totalAmount" },
                    transactions: { $sum: 1 }
                }
            },
            { $sort: { _id: 1 } }
        ]);

        return {
            success: true,
            data: {
                summary: sales.length > 0 ? sales[0] : { totalRevenue: 0, totalSales: 0, itemsSold: 0 },
                daily: dailySales
            }
        };
    }

    /**
     * Generates a summary of all purchases within a date range
     */
    static async getPurchaseSummary(startDate, endDate, userRole) {
        let start = startDate ? new Date(startDate) : null;
        let end = endDate ? new Date(endDate) : null;

        if (userRole !== "admin") {
            const fy = getFinancialYearRange();
            if (!start || start < fy.start) start = fy.start;
            if (!end || end > fy.end) end = fy.end;
        }

        const query = {};
        if (start || end) {
            query.createdAt = {};
            if (start) query.createdAt.$gte = start;
            if (end) query.createdAt.$lte = end;
        }

        const purchases = await Purchase.aggregate([
            { $match: query },
            {
                $group: {
                    _id: null,
                    totalSpend: { $sum: "$totalAmount" },
                    totalLandedSpend: { $sum: "$landedTotalAmount" },
                    totalPurchases: { $sum: 1 },
                    itemsBought: {
                        $sum: {
                            $reduce: {
                                input: "$items",
                                initialValue: 0,
                                in: { $add: ["$$value", "$$this.quantity"] }
                            }
                        }
                    }
                }
            }
        ]);

        // Daily breakdown
        const dailyPurchases = await Purchase.aggregate([
            { $match: query },
            {
                $group: {
                    _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
                    spend: { $sum: "$landedTotalAmount" },
                    transactions: { $sum: 1 }
                }
            },
            { $sort: { _id: 1 } }
        ]);

        return {
            success: true,
            data: {
                summary: purchases.length > 0 ? purchases[0] : { totalSpend: 0, totalLandedSpend: 0, totalPurchases: 0, itemsBought: 0 },
                daily: dailyPurchases
            }
        };
    }
}

export default ReportService;
