import AnalyticsService from "../services/AnalyticsService.js";

export const getDashboardKPIs = async (req, res, next) => {
    try {
        const { startDate, endDate } = req.query;
        const result = await AnalyticsService.getDashboardKPIs(startDate, endDate);

        res.status(200).json({
            status: "success",
            data: result
        });
    } catch (error) {
        next(error);
    }
};

export const getSalesTrend = async (req, res, next) => {
    try {
        const result = await AnalyticsService.getSalesTrend();

        res.status(200).json({
            status: "success",
            data: result
        });
    } catch (error) {
        next(error);
    }
};

export const getRevenueByPayment = async (req, res, next) => {
    try {
        const result = await AnalyticsService.getRevenueByPayment();

        res.status(200).json({
            status: "success",
            data: result
        });
    } catch (error) {
        next(error);
    }
};

export const getTopProducts = async (req, res, next) => {
    try {
        const { limit } = req.query;
        const result = await AnalyticsService.getTopProducts(limit);

        res.status(200).json({
            status: "success",
            data: result
        });
    } catch (error) {
        next(error);
    }
};

export const getFinancingReport = async (req, res, next) => {
    try {
        const result = await AnalyticsService.getFinancingReport();

        res.status(200).json({
            status: "success",
            data: result
        });
    } catch (error) {
        next(error);
    }
};

export const getStockoutPredictions = async (req, res, next) => {
    try {
        const result = await AnalyticsService.getStockoutPredictions();

        res.status(200).json({
            status: "success",
            data: result
        });
    } catch (error) {
        next(error);
    }
};

export const getABCAnalysis = async (req, res, next) => {
    try {
        const result = await AnalyticsService.getABCAnalysis();

        res.status(200).json({
            status: "success",
            data: result
        });
    } catch (error) {
        next(error);
    }
};
