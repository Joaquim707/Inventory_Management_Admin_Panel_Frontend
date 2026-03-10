import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import connectDB from "./src/config/db.js";
import logger from "./src/utils/logger.js";
import authRoutes from "./src/routes/auth.routes.js";
import productRoutes from "./src/routes/product.routes.js";
import saleRoutes from "./src/routes/sale.routes.js";
import purchaseRoutes from "./src/routes/purchase.routes.js";
import categoryRoutes from "./src/routes/category.routes.js";
import stockRoutes from "./src/routes/stock.routes.js";
import errorHandler from "./src/middleware/error.middleware.js";
import AppError from "./src/utils/AppError.js";
import { apiLimiter, authLimiter } from "./src/middleware/rateLimit.middleware.js";
import analyticsRoutes from "./src/routes/analytics.routes.js";
import inventoryRoutes from "./src/routes/inventory.routes.js";
import warehouseRoutes from "./src/routes/warehouse.routes.js";
import supplierRoutes from "./src/routes/supplier.routes.js";
import healthRoutes from "./src/routes/health.routes.js";
import reportRoutes from "./src/routes/report.routes.js";
import userRoutes from "./src/routes/user.routes.js";

// Load env vars
dotenv.config();

// Connect to database
connectDB();

const app = express();

// Implement CORS FIRST so preflight checks pass before getting rate limited
app.use(
    cors({
        origin: "http://localhost:5173",
        credentials: true,
    })
);

// Set security HTTP headers
app.use(helmet());

// Global Rate Limiting
app.use("/api", apiLimiter);

// Development logging
if (process.env.NODE_ENV === "development") {
    app.use((req, res, next) => {
        logger.http(`${req.method} ${req.url}`);
        next();
    });
}

// Body parser, reading data from body into req.body
app.use(express.json({ limit: "10kb" }));
app.use(cookieParser());

// 2) ROUTES
app.use("/api/auth", authLimiter, authRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/products", productRoutes);
app.use("/api/product", productRoutes); // Alias
app.use("/api/sales", saleRoutes);
app.use("/api/stock", stockRoutes);
app.use("/api/purchases", purchaseRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/inventory", inventoryRoutes);
app.use("/api/warehouses", warehouseRoutes);
app.use("/api/warehouse", warehouseRoutes); // Alias
app.use("/api/suppliers", supplierRoutes);
app.use("/api/supplier", supplierRoutes); // Alias
app.use("/api/reports", reportRoutes);
app.use("/api/users", userRoutes);
app.use("/api/health", healthRoutes);

// Handle unhandled routes
app.use((req, res, next) => {
    res.status(404).json({
        success: false,
        message: `Route not found - ${req.originalUrl}`,
    });
});

// 3) GLOBAL ERROR HANDLING MIDDLEWARE
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
    logger.info(`Server running on port ${PORT} in ${process.env.NODE_ENV || "development"} mode`);
});

// Handle unhandled rejections
process.on("unhandledRejection", (err) => {
    logger.error("UNHANDLED REJECTION! 💥 Shutting down...");
    logger.error(err.name, err.message);
    server.close(() => {
        process.exit(1);
    });
});