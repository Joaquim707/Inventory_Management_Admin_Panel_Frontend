import Sale from "../models/Sale.js";
import Product from "../models/Product.js";
import Inventory from "../models/Inventory.js";
import Purchase from "../models/Purchase.js";
import mongoose from "mongoose";

class AnalyticsService {
    /**
     * Get Dashboard KPIs (Sales, Revenue, etc.)
     */
    static async getDashboardKPIs(startDate, endDate) {
        const query = {};
        if (startDate || endDate) {
            query.createdAt = {};
            if (startDate) query.createdAt.$gte = new Date(startDate);
            if (endDate) query.createdAt.$lte = new Date(endDate);
        }

        const totalSales = await Sale.countDocuments(query);
        const revenueData = await Sale.aggregate([
            { $match: query },
            { $group: { _id: null, totalRevenue: { $sum: "$totalAmount" } } }
        ]);
        const totalRevenue = revenueData.length > 0 ? revenueData[0].totalRevenue : 0;

        const purchaseData = await Purchase.aggregate([
            { $match: query },
            { $group: { _id: null, totalPurchase: { $sum: "$totalAmount" }, totalLanded: { $sum: "$landedTotalAmount" } } }
        ]);
        const totalPurchase = purchaseData.length > 0 ? purchaseData[0].totalPurchase : 0;
        const totalLanded = purchaseData.length > 0 ? purchaseData[0].totalLanded : 0;

        return {
            totalSales,
            totalRevenue,
            totalPurchase,
            totalLanded,
            netFlow: totalRevenue - totalPurchase,
            trueNetFlow: totalRevenue - totalLanded
        };
    }

    /**
     * Get Monthly Sales Trend
     */
    static async getSalesTrend() {
        return await Sale.aggregate([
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
    static async getRevenueByPayment() {
        return await Sale.aggregate([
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
    static async getTopProducts(limit = 5) {
        return await Sale.aggregate([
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

    /**
     * ABC Analysis based on revenue contribution
     */
    static async getABCAnalysis() {
        const productPerformance = await Sale.aggregate([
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

        const totalRevenue = productPerformance.reduce((sum, p) => sum + p.revenue, 0);
        let cumulativeRevenue = 0;
        const analysis = [];

        for (const performance of productPerformance) {
            const product = await Product.findById(performance._id).select("name sku brand modelNumber");
            if (!product) continue;

            cumulativeRevenue += performance.revenue;
            const revenuePercentage = totalRevenue > 0 ? (cumulativeRevenue / totalRevenue) * 100 : 0;

            let category = "C";
            if (revenuePercentage <= 70) category = "A";
            else if (revenuePercentage <= 90) category = "B";

            analysis.push({
                productId: product._id,
                name: product.name,
                sku: product.sku,
                brand: product.brand,
                model: product.modelNumber,
                revenue: performance.revenue,
                totalSold: performance.totalSold,
                revenuePercentage: totalRevenue > 0 ? parseFloat(((performance.revenue / totalRevenue) * 100).toFixed(2)) : 0,
                cumulativeRevenuePercentage: parseFloat(revenuePercentage.toFixed(2)),
                category
            });
        }

        return analysis;
    }

    /**
     * Get Revenue breakdown by Finance Provider
     */
    static async getFinancingReport() {
        return await Sale.aggregate([
            { $match: { paymentMethod: "FINANCE" } },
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
