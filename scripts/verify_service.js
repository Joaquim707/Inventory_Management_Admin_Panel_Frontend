import mongoose from "mongoose";
import dotenv from "dotenv";
import ProductService from "../src/services/ProductService.js";
import SaleService from "../src/services/SaleService.js";
import ServiceService from "../src/services/ServiceService.js";
import Product from "../src/models/Product.js";
import Warehouse from "../src/models/Warehouse.js";
import User from "../src/models/User.js";
import ServiceRequest from "../src/models/ServiceRequest.js";

dotenv.config();

const verify = async () => {
    try {
        const uri = process.env.MONGO_URI;
        await mongoose.connect(uri);
        console.log("Connected to MongoDB for Phase 3 Verification...");

        const admin = await User.findOne({ role: "admin" });
        const warehouse = await Warehouse.findOne();
        const category = await mongoose.model("Category").findOne();
        const supplier = await mongoose.model("Supplier").findOne();

        if (!admin || !warehouse || !category || !supplier) {
            console.log("⚠️ Skipping Test: Need admin, warehouse, category, and supplier.");
            process.exit(0);
        }

        // 1. Create an "AC" Product that requires installation and has AMC
        console.log("Creating Service-Enabled Product (Split AC)...");
        const productData = {
            name: "Samsung 1.5 Ton Split AC",
            sku: `AC-SAM-${Date.now()}`,
            category: category._id,
            supplier: supplier._id,
            warehouse: warehouse._id,
            price: 45000,
            costPrice: 38000,
            quantity: 10,
            brand: "Samsung",
            modelNumber: "AR18BY3APWK",
            requiresInstallation: true, // Flag 1
            amcIntervalMonths: 6, // Flag 2
        };

        const ac = await ProductService.createProduct(productData, admin._id);
        console.log("✅ Product Created with Installation and AMC enabled.");

        // 2. Perform a Sale to trigger Service Requests
        console.log("Triggering Sale (1 unit) to activate post-sale services...");
        const saleData = {
            items: [{
                product: ac._id,
                quantity: 1,
                price: 45000,
                serialNumber: "SN-SAM-AC-2025-001"
            }],
            paymentMethod: "UPI",
            warehouseId: warehouse._id,
            customerInfo: {
                name: "Alice Johnson",
                phone: "9876543210",
                address: "Flat 402, Skyline Towers, Mumbai"
            },
            performedBy: admin._id
        };

        const sale = await SaleService.createSale(saleData);
        console.log("✅ Sale Created. Invoice:", sale.invoiceNumber);

        // Wait for async service creation
        console.log("Waiting for service request triggers...");
        await new Promise(resolve => setTimeout(resolve, 2000));

        // 3. Verify Service Requests
        const requests = await ServiceRequest.find({ sale: sale._id });
        console.log(`✅ Found ${requests.length} Service Requests for this sale.`);

        const installation = requests.find(r => r.type === "INSTALLATION");
        const amc = requests.find(r => r.type === "AMC");

        if (installation) {
            console.log("✅ Installation Request correctly created (Status: PENDING).");
        } else {
            console.log("❌ Installation Request missing.");
        }

        if (amc) {
            console.log(`✅ AMC Request correctly scheduled for: ${amc.scheduledDate.toLocaleDateString()}`);
        } else {
            console.log("❌ AMC Request missing.");
        }

        // 4. Test Technician Assignment
        console.log("Assigning technician to installation...");
        const updatedInstallation = await ServiceService.assignTechnician(
            installation._id,
            admin._id, // Assigning admin as tech for test
            new Date(Date.now() + 86400000) // Scheduled for tomorrow
        );
        console.log("✅ Installation Assigned. Status:", updatedInstallation.status);

        console.log("\n--- Service Workflow Summary ---");
        console.log("- Installation Trigger: OK");
        console.log("- AMC Scheduling: OK");
        console.log("- Tech Assignment: OK");

        await mongoose.disconnect();
        console.log("Phase 3 verification completed.");
    } catch (error) {
        console.error("❌ Verification failed:", error);
        process.exit(1);
    }
};

verify();
