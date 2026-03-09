import ServiceRequest from "../models/ServiceRequest.js";
import Product from "../models/Product.js";
import Sale from "../models/Sale.js";
import logger from "../utils/logger.js";
import AppError from "../utils/AppError.js";

class ServiceService {
    /**
     * Automatically create service requests based on sale items
     */
    static async createRequestsFromSale(saleId) {
        try {
            const sale = await Sale.findById(saleId).populate("items.product");
            if (!sale) throw new AppError("Sale not found", 404);

            for (const item of sale.items) {
                const product = item.product;

                // 1. Check for Installation
                if (product.requiresInstallation) {
                    await ServiceRequest.create({
                        type: "INSTALLATION",
                        status: "PENDING",
                        product: product._id,
                        sale: sale._id,
                        warehouse: sale.warehouse,
                        customerInfo: sale.customerInfo,
                        serialNumber: item.serialNumber,
                        notes: `Automated installation request for ${product.name}`
                    });
                    logger.info(`Installation request created for product ${product.name} in Sale ${sale.invoiceNumber}`);
                }

                // 2. Check for AMC
                if (product.amcIntervalMonths > 0) {
                    const scheduledDate = new Date();
                    scheduledDate.setMonth(scheduledDate.getMonth() + product.amcIntervalMonths);

                    await ServiceRequest.create({
                        type: "AMC",
                        status: "PENDING",
                        product: product._id,
                        sale: sale._id,
                        warehouse: sale.warehouse,
                        customerInfo: sale.customerInfo,
                        serialNumber: item.serialNumber,
                        scheduledDate,
                        notes: `Scheduled AMC check-up (Interval: ${product.amcIntervalMonths} months)`
                    });
                    logger.info(`AMC request scheduled for product ${product.name} in Sale ${sale.invoiceNumber}`);
                }
            }
        } catch (error) {
            logger.error(`Failed to create service requests for sale ${saleId}: ${error.message}`);
            // We don't throw here to avoid failing the sale process if service creation fails
        }
    }

    /**
     * Assign a technician to a service request
     */
    static async assignTechnician(requestId, technicianId, scheduledDate) {
        const request = await ServiceRequest.findById(requestId);
        if (!request) throw new AppError("Service request not found", 404);

        request.technician = technicianId;
        request.scheduledDate = scheduledDate;
        request.status = "ASSIGNED";

        await request.save();
        logger.info(`Technician ${technicianId} assigned to service request ${requestId}`);
        return request;
    }

    /**
     * Mark a service request as completed
     */
    static async completeService(requestId, notes = "") {
        const request = await ServiceRequest.findById(requestId);
        if (!request) throw new AppError("Service request not found", 404);

        request.status = "COMPLETED";
        request.completedDate = new Date();
        if (notes) request.notes += `\nCompletion Notes: ${notes}`;

        await request.save();
        logger.info(`Service request ${requestId} marked as completed`);
        return request;
    }

    /**
     * Get all pending service requests for a warehouse/technician
     */
    static async getPendingServices(filters = {}) {
        const query = { status: { $in: ["PENDING", "ASSIGNED"] } };
        if (filters.warehouse) query.warehouse = filters.warehouse;
        if (filters.technician) query.technician = filters.technician;
        if (filters.type) query.type = filters.type;

        return await ServiceRequest.find(query)
            .populate("product", "name brand modelNumber")
            .populate("technician", "name email")
            .sort({ scheduledDate: 1 });
    }
}

export default ServiceService;
