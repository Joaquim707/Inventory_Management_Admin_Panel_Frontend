import Sale from "../models/Sale.js";
import Product from "../models/Product.js";
import Inventory from "../models/Inventory.js";
import Purchase from "../models/Purchase.js";
import mongoose from "mongoose";
import { getFinancialYearRange } from "../utils/dateUtils.js";

class AnalyticsService {
    /**
     * Get Dashboard KPIs (Sales, Revenue, etc.)
     */
    static async getDashboardKPIs(startDate, endDate, userRole) {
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

        const [
            totalSales,
            revenueData,
            purchaseData,
            totalProducts,
            inventoryData,
        ] = await Promise.all([
            Sale.countDocuments(query),
            Sale.aggregate([
                { $match: query },
                { $group: { _id: null, totalRevenue: { $sum: "$totalAmount" } } }
            ]),
            Purchase.aggregate([
                { $match: query },
                { $group: { _id: null, totalPurchase: { $sum: "$totalAmount" }, totalLanded: { $sum: "$landedTotalAmount" } } }
            ]),
            Product.countDocuments(),
            Inventory.aggregate([
                { $group: { _id: null, totalUnits: { $sum: "$quantity" } } }
            ]),
        ]);

        const totalRevenue = revenueData.length > 0 ? revenueData[0].totalRevenue : 0;
        const totalPurchase = purchaseData.length > 0 ? purchaseData[0].totalPurchase : 0;
        const totalLanded = purchaseData.length > 0 ? purchaseData[0].totalLanded : 0;
        const totalInventoryUnits = inventoryData.length > 0 ? inventoryData[0].totalUnits : 0;

        return {
            totalSales,
            totalRevenue,
            totalPurchase,
            totalLanded,
            netFlow: totalRevenue - totalPurchase,
            trueNetFlow: totalRevenue - totalLanded,
            totalProducts,
            totalInventoryUnits,
        };
    }

    /**
     * Get Monthly Sales Trend
     */
    static async getSalesTrend(userRole) {
        const query = {};
        if (userRole !== "admin") {
            const { start, end } = getFinancialYearRange();
            query.createdAt = { $gte: start, $lte: end };
        }

        return await Sale.aggregate([
            { $match: query },
            {
                $group: {
                    _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
                    revenue: { $sum: "$totalAmount" },
                    salesCount: { $sum: 1 }
                }
            },
            { $sort: { "_id": 1 } }
        ]);
    }

    /**
     * Get Revenue breakdown by Payment Method
     */
    static async getRevenueByPayment(userRole) {
        const query = {};
        if (userRole !== "admin") {
            const { start, end } = getFinancialYearRange();
            query.createdAt = { $gte: start, $lte: end };
        }

        return await Sale.aggregate([
            { $match: query },
            {
                $group: {
                    _id: "$paymentMethod",
                    revenue: { $sum: "$totalAmount" },
                    count: { $sum: 1 }
                }
            }
        ]);
    }

    /**
     * Get Top selling products
     */
    static async getTopProducts(limit = 5, userRole) {
        const query = {};
        if (userRole !== "admin") {
            const { start, end } = getFinancialYearRange();
            query.createdAt = { $gte: start, $lte: end };
        }

        return await Sale.aggregate([
            { $match: query },
            { $unwind: "$items" },
            {
                $group: {
                    _id: "$items.product",
                    totalSold: { $sum: "$items.quantity" },
                    revenue: { $sum: { $multiply: ["$items.quantity", "$items.price"] } }
                }
            },
            { $sort: { totalSold: -1 } },
            { $limit: Number(limit) },
            {
                $lookup: {
                    from: "products",
                    localField: "_id",
                    foreignField: "_id",
                    as: "productDetails"
                }
            },
            { $unwind: "$productDetails" },
            {
                $project: {
                    name: "$productDetails.name",
                    sku: "$productDetails.sku",
                    totalSold: 1,
                    revenue: 1
                }
            }
        ]);
    }

    /**
     * Predict stockouts based on sales velocity of the last 30 days
     */
    static async getStockoutPredictions() {
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        const salesVelocity = await Sale.aggregate([
            { $match: { createdAt: { $gte: thirtyDaysAgo } } },
            { $unwind: "$items" },
            {
                $group: {
                    _id: "$items.product",
                    totalSold: { $sum: "$items.quantity" }
                }
            }
        ]);

        const predictions = [];
        for (const velocity of salesVelocity) {
            const product = await Product.findById(velocity._id).select("name sku");
            if (!product) continue;

            const totalInventory = await Inventory.aggregate([
                { $match: { product: product._id } },
                { $group: { _id: "$product", totalQuantity: { $sum: "$quantity" } } }
            ]);

            const currentStock = totalInventory.length > 0 ? totalInventory[0].totalQuantity : 0;
            const dailyVelocity = velocity.totalSold / 30;

            if (dailyVelocity > 0) {
                const daysRemaining = Math.floor(currentStock / dailyVelocity);
                if (daysRemaining <= 14) {
                    predictions.push({
                        productId: product._id,
                        name: product.name,
                        sku: product.sku,
                        currentStock,
                        dailyVelocity: parseFloat(dailyVelocity.toFixed(2)),
                        daysRemaining
                    });
                }
            }
        }

        return predictions.sort((a, b) => a.daysRemaining - b.daysRemaining);
    }

    static async getABCAnalysis(userRole) {
        try {
            const query = {};
            if (userRole !== "admin") {
                const { start, end } = getFinancialYearRange();
                query.createdAt = { $gte: start, $lte: end };
            }

            // 1. Get sales performance for all products with sales in the query range
            const productPerformance = await Sale.aggregate([
                { $match: query },
                { $unwind: "$items" },
                {
                    $group: {
                        _id: "$items.product",
                        revenue: { $sum: { $multiply: ["$items.quantity", "$items.price"] } },
                        totalSold: { $sum: "$items.quantity" }
                    }
                },
                { $sort: { revenue: -1 } }
            ]);

            // 2. Get all products to include those with 0 sales
            const allProducts = await Product.find().select("name sku brand modelNumber");

            // Map performance to products
            const perfMap = new Map(productPerformance.map(p => [p._id.toString(), p]));

            const totalRevenue = productPerformance.reduce((sum, p) => sum + p.revenue, 0);
            let cumulativeRevenue = 0;
            const analysis = [];

            // Sort all products: those with sales first (by revenue), then others
            const sortedProducts = allProducts.sort((a, b) => {
                const perfA = perfMap.get(a._id.toString())?.revenue || 0;
                const perfB = perfMap.get(b._id.toString())?.revenue || 0;
                return perfB - perfA;
            });

            for (const product of sortedProducts) {
                const perf = perfMap.get(product._id.toString()) || { revenue: 0, totalSold: 0 };

                let category = "C";
                let revenuePct = 0;
                let cumulativePct = 0;

                if (totalRevenue > 0 && perf.revenue > 0) {
                    const prevCumulativePct = (cumulativeRevenue / totalRevenue) * 100;
                    cumulativeRevenue += perf.revenue;
                    const currentCumulativePct = (cumulativeRevenue / totalRevenue) * 100;

                    revenuePct = (perf.revenue / totalRevenue) * 100;
                    cumulativePct = currentCumulativePct;

                    // Thresholds: A (top 70%), B (next 20%), C (bottom 10%)
                    // We check if the item contributes TO the top percentages
                    if (prevCumulativePct < 70) category = "A";
                    else if (prevCumulativePct < 90) category = "B";
                    else category = "C";
                } else {
                    // Items with 0 revenue or if business has 0 total revenue
                    category = "C";
                    cumulativePct = totalRevenue > 0 ? (cumulativeRevenue / totalRevenue) * 100 : 0;
                }

                analysis.push({
                    productId: product._id,
                    name: product.name,
                    sku: product.sku,
                    brand: product.brand,
                    model: product.modelNumber,
                    revenue: perf.revenue,
                    totalSold: perf.totalSold,
                    revenuePercentage: parseFloat(revenuePct.toFixed(2)),
                    cumulativeRevenuePercentage: parseFloat(cumulativePct.toFixed(2)),
                    category
                });
            }

            return analysis;
        } catch (error) {
            throw error;
        }
    }

    /**
     * Get Revenue breakdown by Finance Provider
     */
    static async getFinancingReport(userRole) {
        const query = { paymentMethod: "FINANCE" };
        if (userRole !== "admin") {
            const { start, end } = getFinancialYearRange();
            query.createdAt = { $gte: start, $lte: end };
        }

        return await Sale.aggregate([
            { $match: query },
            {
                $group: {
                    _id: "$financeDetails.provider",
                    revenue: { $sum: "$totalAmount" },
                    count: { $sum: 1 },
                    totalLoan: { $sum: "$financeDetails.loanAmount" },
                    totalDownPayment: { $sum: "$financeDetails.downPayment" }
                }
            }
        ]);
    }
}

export default AnalyticsService;
