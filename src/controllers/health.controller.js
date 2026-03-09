import mongoose from "mongoose";
import os from "os";

/**
 * @desc    Get system health status
 * @route   GET /api/health
 * @access  Public
 */
export const getHealth = async (req, res) => {
    try {
        const dbStatus = mongoose.connection.readyState === 1 ? "connected" : "disconnected";

        const healthStatus = {
            status: "success",
            timestamp: new Date().toISOString(),
            uptime: process.uptime(),
            system: {
                platform: process.platform,
                cpuUsage: process.cpuUsage(),
                memoryUsage: process.memoryUsage(),
                loadAverage: os.loadavg(),
            },
            database: {
                status: dbStatus,
                name: mongoose.connection.name,
            },
            api: {
                version: "1.0.0",
                environment: process.env.NODE_ENV || "development"
            }
        };

        if (dbStatus === "connected") {
            res.status(200).json(healthStatus);
        } else {
            res.status(503).json({
                ...healthStatus,
                status: "error",
                message: "Database connection is not healthy"
            });
        }
    } catch (error) {
        res.status(500).json({
            status: "error",
            message: error.message
        });
    }
};
