import SaleService from "../services/SaleService.js";

export const createSale = async (req, res, next) => {
    try {
        const sale = await SaleService.createSale({
            ...req.body,
            performedBy: req.user.id
        });
        res.status(201).json({
            status: "success",
            data: sale
        });
    } catch (error) {
        next(error);
    }
};

export const getAllSales = async (req, res, next) => {
    try {
        const result = await SaleService.getAllSales(req.user.role, req.query);
        res.status(200).json({
            status: "success",
            data: result
        });
    } catch (error) {
        next(error);
    }
};
