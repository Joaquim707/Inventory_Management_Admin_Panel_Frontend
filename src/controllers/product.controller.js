import ProductService from "../services/ProductService.js";
import BarcodeService from "../services/BarcodeService.js";

export const getAllProducts = async (req, res, next) => {
    try {
        const result = await ProductService.getAllProducts(req.query);
        res.status(200).json({
            status: "success",
            data: result
        });
    } catch (error) {
        next(error);
    }
};

export const getStockValuation = async (req, res, next) => {
    try {
        const valuation = await ProductService.getStockValuation();
        res.status(200).json({
            status: "success",
            data: valuation
        });
    } catch (error) {
        next(error);
    }
};

export const getLowStockProducts = async (req, res, next) => {
    try {
        const result = await ProductService.getLowStockProducts(req.query);
        res.status(200).json({
            status: "success",
            data: result
        });
    } catch (error) {
        next(error);
    }
};

export const createProduct = async (req, res, next) => {
    try {
        const product = await ProductService.createProduct(req.body, req.user.id);
        res.status(201).json({
            status: "success",
            data: product
        });
    } catch (error) {
        next(error);
    }
};

export const getProduct = async (req, res, next) => {
    try {
        const product = await ProductService.getProductById(req.params.id);
        res.status(200).json({
            status: "success",
            data: product
        });
    } catch (error) {
        next(error);
    }
};

export const updateProduct = async (req, res, next) => {
    try {
        const product = await ProductService.updateProduct(req.params.id, req.body);
        res.status(200).json({
            status: "success",
            data: product
        });
    } catch (error) {
        next(error);
    }
};

export const deleteProduct = async (req, res, next) => {
    try {
        await ProductService.deleteProduct(req.params.id);
        res.status(204).json({
            status: "success",
            data: null
        });
    } catch (error) {
        next(error);
    }
};

export const getProductBarcode = async (req, res, next) => {
    try {
        const product = await ProductService.getProductById(req.params.id);
        const barcodeData = BarcodeService.generateProductBarcodeData(product);

        res.status(200).json({
            status: "success",
            data: barcodeData
        });
    } catch (error) {
        next(error);
    }
};
