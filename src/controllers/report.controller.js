import ReportService from "../services/ReportService.js";
import AppError from "../utils/AppError.js";

// @desc    Get inventory valuation
// @route   GET /api/reports/valuation
// @access  Protected (Admin/Manager)
export const getInventoryValuation = async (req, res, next) => {
    try {
        const result = await ReportService.getInventoryValuation();
        res.status(200).json(result);
    } catch (error) {
        next(new AppError(error.message, 500));
    }
};

// @desc    Get low stock report
// @route   GET /api/reports/low-stock
// @access  Protected (Admin/Manager)
export const getLowStockReport = async (req, res, next) => {
    try {
        const result = await ReportService.getLowStock();
        res.status(200).json(result);
    } catch (error) {
        next(new AppError(error.message, 500));
    }
};

// @desc    Get sales summary report
// @route   GET /api/reports/sales
// @access  Protected (Admin/Manager)
export const getSalesSummary = async (req, res, next) => {
    try {
        const { startDate, endDate } = req.query;
        const result = await ReportService.getSalesSummary(startDate, endDate, req.user.role);
        res.status(200).json(result);
    } catch (error) {
        next(new AppError(error.message, 500));
    }
};

// @desc    Get purchase summary report
// @route   GET /api/reports/purchases
// @access  Protected (Admin/Manager)
export const getPurchaseSummary = async (req, res, next) => {
    try {
        const { startDate, endDate } = req.query;
        const result = await ReportService.getPurchaseSummary(startDate, endDate, req.user.role);
        res.status(200).json(result);
    } catch (error) {
        next(new AppError(error.message, 500));
    }
};
