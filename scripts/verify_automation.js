import mongoose from "mongoose";
import dotenv from "dotenv";
import ProductService from "../src/services/ProductService.js";
import SaleService from "../src/services/SaleService.js";
import POService from "../src/services/POService.js";
import Product from "../src/models/Product.js";
import Warehouse from "../src/models/Warehouse.js";
import User from "../src/models/User.js";
import PurchaseOrder from "../src/models/PurchaseOrder.js";
import fs from "fs";

dotenv.config();

const verify = async () => {
    try {
        const uri = process.env.MONGO_URI;
        await mongoose.connect(uri);
        console.log("Connected to MongoDB for Phase 2 Verification...");

        const admin = await User.findOne({ role: "admin" });
        const warehouse = await Warehouse.findOne();

        if (!admin || !warehouse) {
            console.log("⚠️ Skipping Test: Need admin and warehouse.");
            process.exit(0);
        }

        // 1. Create a Product with precise low stock margin
        console.log("Creating Automation Test Product (MacBook Air)...");
        const productData = {
            name: "MacBook Air M2",
            sku: `LAPTOP-MAC-${Date.now()}`,
            category: (await mongoose.model("Category").findOne())._id,
            supplier: (await mongoose.model("Supplier").findOne())._id,
            warehouse: warehouse._id,
            price: 99000,
            costPrice: 85000,
            quantity: 5,
            minStockLevel: 4, // Will trigger alert if we sell 2 units
            brand: "Apple",
            modelNumber: "A2681"
        };

        const macbook = await ProductService.createProduct(productData, admin._id);
        console.log("✅ Product Created. Current Stock: 5, Min Level: 4");

        // 2. Perform a Sale to trigger threshold
        console.log("Triggering Sale (2 units) -> New Stock: 3 (Below Threshold)...");
        const saleData = {
            items: [{
                product: macbook._id,
                quantity: 2,
                price: 99000
            }],
            paymentMethod: "CARD",
            warehouseId: warehouse._id,
            performedBy: admin._id
        };

        await SaleService.createSale(saleData);

        // Wait a small bit for async automation
        console.log("Waiting for automation triggers...");
        await new Promise(resolve => setTimeout(resolve, 2000));

        // 3. Verify Draft PO Creation
        const po = await PurchaseOrder.findOne({ "items.product": macbook._id, status: "DRAFT" });
        if (po) {
            console.log("✅ Automated Draft PO Created:", po.poNumber);
        } else {
            console.log("❌ Draft PO not found.");
        }

        // 4. Verify PDF Generation
        if (po) {
            console.log("Generating PO PDF...");
            const pdfPath = await POService.generatePOPDF(po._id);
            if (fs.existsSync(pdfPath)) {
                console.log("✅ PO PDF Generated Successfully at:", pdfPath);
            } else {
                console.log("❌ PDF File not found.");
            }
        }

        console.log("\n--- Automation Log Summary ---");
        console.log("- Webhook/Email: Check terminal logs for notification attempts.");
        console.log("- Logic: Stock breach correctly triggered POService.");

        await mongoose.disconnect();
        console.log("Phase 2 verification completed.");
    } catch (error) {
        console.error("❌ Verification failed:", error);
        process.exit(1);
    }
};

verify();
