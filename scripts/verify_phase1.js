import mongoose from "mongoose";
import dotenv from "dotenv";
import InventoryService from "../src/services/InventoryService.js";
import BarcodeService from "../src/services/BarcodeService.js";
import Product from "../src/models/Product.js";
import Warehouse from "../src/models/Warehouse.js";
import Inventory from "../src/models/Inventory.js";
import User from "../src/models/User.js";

dotenv.config();

const verify = async () => {
    try {
        const uri = process.env.MONGO_URI;
        if (!uri) {
            throw new Error("MONGO_URI not found in environment variables");
        }

        console.log("Connecting to MongoDB...");
        await mongoose.connect(uri);
        console.log("Connected successfully.");

        // 1. Test Barcode Service
        const sampleProduct = await Product.findOne();
        if (sampleProduct) {
            const barcodeData = BarcodeService.generateProductBarcodeData(sampleProduct);
            console.log("✅ Barcode Service Test:", barcodeData.sku === sampleProduct.sku ? "PASSED" : "FAILED");
            console.log("   - Barcode Data:", JSON.stringify(barcodeData, null, 2));
        }

        // 2. Test Stock Transfer Logic
        const product = await Product.findOne();
        const warehouses = await Warehouse.find().limit(2);
        const admin = await User.findOne({ role: "admin" });

        if (product && warehouses.length >= 2 && admin) {
            const fromWarehouse = warehouses[0];
            const toWarehouse = warehouses[1];

            console.log(`Setting up initial stock for ${product.name}...`);
            await Inventory.findOneAndUpdate(
                { product: product._id, warehouse: fromWarehouse._id },
                { quantity: 20 },
                { upsert: true }
            );

            console.log(`Transferring 5 units from ${fromWarehouse.name} to ${toWarehouse.name}...`);
            await InventoryService.transferStock(
                product._id,
                fromWarehouse._id,
                toWarehouse._id,
                5,
                admin._id,
                "Verification Test"
            );

            const sourceInv = await Inventory.findOne({ product: product._id, warehouse: fromWarehouse._id });
            const destInv = await Inventory.findOne({ product: product._id, warehouse: toWarehouse._id });

            console.log(`Source Stock: ${sourceInv.quantity}, Destination Stock: ${destInv.quantity}`);
            console.log("✅ Stock Transfer Test:", (sourceInv.quantity === 15) ? "PASSED" : "FAILED");
        } else {
            console.log("⚠️ Skipping Stock Transfer Test: Need at least 2 warehouses, 1 product, and 1 admin user.");
        }

        await mongoose.disconnect();
        console.log("Verification completed.");
    } catch (error) {
        console.error("❌ Verification failed:", error);
        process.exit(1);
    }
};

verify();
