import PDFDocument from "pdfkit";
import fs from "fs";
import path from "path";
import PurchaseOrder from "../models/PurchaseOrder.js";
import Product from "../models/Product.js";
import logger from "../utils/logger.js";
import AppError from "../utils/AppError.js";

class POService {
    static async createDraftPO(productId, quantityToOrder) {
        try {
            const product = await Product.findById(productId).populate("supplier");
            if (!product) throw new AppError("Product not found", 404);

            const supplier = product.supplier;
            if (!supplier) throw new AppError("Product has no assigned supplier", 400);

            // Check if there's already a DRAFT PO for this supplier
            let po = await PurchaseOrder.findOne({
                supplier: supplier._id,
                status: "DRAFT"
            });

            const costPerUnit = product.costPrice || 0;
            const itemTotal = quantityToOrder * costPerUnit;

            if (po) {
                // Check if product already in PO
                const itemIndex = po.items.findIndex(item => item.product.toString() === productId.toString());
                if (itemIndex > -1) {
                    po.items[itemIndex].quantity += quantityToOrder;
                    po.items[itemIndex].estimatedCost = po.items[itemIndex].quantity * costPerUnit;
                } else {
                    po.items.push({
                        product: productId,
                        quantity: quantityToOrder,
                        estimatedCost: itemTotal
                    });
                }
                po.totalEstimatedAmount = po.items.reduce((sum, item) => sum + item.estimatedCost, 0);
                await po.save();
            } else {
                // Create new DRAFT PO
                const poNumber = `PO-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
                po = await PurchaseOrder.create({
                    supplier: supplier._id,
                    poNumber,
                    items: [{
                        product: productId,
                        quantity: quantityToOrder,
                        estimatedCost: itemTotal
                    }],
                    totalEstimatedAmount: itemTotal,
                    status: "DRAFT"
                });
            }

            logger.info(`Draft PO ${po.poNumber} updated/created for supplier ${supplier.name}`);
            return po;
        } catch (error) {
            logger.error(`Failed to create draft PO: ${error.message}`);
            throw error;
        }
    }

    static async generatePOPDF(poId) {
        try {
            const po = await PurchaseOrder.findById(poId)
                .populate("supplier")
                .populate("items.product");

            if (!po) throw new AppError("Purchase Order not found", 404);

            const doc = new PDFDocument();
            const fileName = `${po.poNumber}.pdf`;
            const filePath = path.join(process.cwd(), "logs", fileName); // Storing in logs for now

            const stream = fs.createWriteStream(filePath);
            doc.pipe(stream);

            // Header
            doc.fontSize(20).text("PURCHASE ORDER", { align: "center" });
            doc.moveDown();
            doc.fontSize(12).text(`PO Number: ${po.poNumber}`);
            doc.text(`Date: ${new Date().toLocaleDateString()}`);
            doc.text(`Status: ${po.status}`);
            doc.moveDown();

            // Supplier Info
            doc.fontSize(14).text("Supplier Details:", { underline: true });
            doc.fontSize(12).text(`Name: ${po.supplier.name}`);
            if (po.supplier.contactPerson) doc.text(`Contact: ${po.supplier.contactPerson}`);
            if (po.supplier.email) doc.text(`Email: ${po.supplier.email}`);
            doc.moveDown();

            // Items Table Header
            doc.fontSize(14).text("Items:", { underline: true });
            doc.moveDown(0.5);

            const tableTop = doc.y;
            doc.fontSize(10);
            doc.text("Product", 50, tableTop);
            doc.text("SKU", 200, tableTop);
            doc.text("Qty", 350, tableTop);
            doc.text("Est. Cost", 450, tableTop);
            doc.moveDown();

            po.items.forEach(item => {
                const y = doc.y;
                doc.text(item.product.name, 50, y);
                doc.text(item.product.sku, 200, y);
                doc.text(item.quantity.toString(), 350, y);
                doc.text(`${item.estimatedCost.toFixed(2)}`, 450, y);
                doc.moveDown();
            });

            doc.moveDown();
            doc.fontSize(14).text(`Total Estimated Amount: ${po.totalEstimatedAmount.toFixed(2)}`, { align: "right" });

            doc.end();

            return new Promise((resolve, reject) => {
                stream.on("finish", () => resolve(filePath));
                stream.on("error", reject);
            });
        } catch (error) {
            logger.error(`Failed to generate PO PDF: ${error.message}`);
            throw error;
        }
    }
}

export default POService;
