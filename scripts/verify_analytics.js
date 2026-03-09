import mongoose from "mongoose";
import dotenv from "dotenv";
import AnalyticsService from "../src/services/AnalyticsService.js";
import Sale from "../src/models/Sale.js";
import Product from "../src/models/Product.js";
import Inventory from "../src/models/Inventory.js";
import User from "../src/models/User.js";
import Warehouse from "../src/models/Warehouse.js";
import Category from "../src/models/Categories.js";
import Supplier from "../src/models/Supplier.js";

dotenv.config();

const verify = async () => {
    try {
        const uri = process.env.MONGO_URI;
        await mongoose.connect(uri);
        console.log("Connected to MongoDB for Phase 4 Verification...");

        const admin = await User.findOne({ role: "admin" });
        const warehouse = await Warehouse.findOne();

        if (!admin || !warehouse) {
            console.log("⚠️ Skipping Test: Need admin and warehouse.");
            process.exit(0);
        }

        // 1. Setup Test Data (iPhone 15 - High Velocity)
        console.log("Setting up iPhone 15 (High Velocity Product)...");
        let iphone = await Product.findOne({ name: "iPhone 15" });
        if (!iphone) {
            iphone = await Product.create({
                name: "iPhone 15",
                sku: `IPHONE15-${Date.now()}`,
                category: (await mongoose.model("Category").findOne())._id,
                supplier: (await mongoose.model("Supplier").findOne())._id,
                warehouse: warehouse._id,
                price: 80000,
                costPrice: 70000,
                brand: "Apple",
                modelNumber: "A3090"
            });
        }

        // Add 20 units stock
        await Inventory.findOneAndUpdate(
            { product: iphone._id, warehouse: warehouse._id },
            { quantity: 20 },
            { upsert: true }
        );

        // Simulate high sales in last 30 days (60 units sold = 2 units/day velocity)
        // Expected Stockout for 20 units @ 2/day = 10 days
        console.log("Simulating 30 days of high sales velocity...");
        await Sale.create({
            items: [{ product: iphone._id, quantity: 60, price: 80000 }],
            totalAmount: 4800000,
            warehouse: warehouse._id,
            paymentMethod: "CARD",
            invoiceNumber: `INV-ANALYTICS-1-${Date.now()}`
        });

        // 2. Setup Test Data (Samsung S23 - Low Velocity)
        console.log("Setting up Samsung S23 (Low Velocity Product)...");
        let s23 = await Product.findOne({ name: "Galaxy S23" });
        if (!s23) {
            s23 = await Product.create({
                name: "Galaxy S23",
                sku: `S23-${Date.now()}`,
                category: (await mongoose.model("Category").findOne())._id,
                supplier: (await mongoose.model("Supplier").findOne())._id,
                warehouse: warehouse._id,
                price: 70000,
                costPrice: 60000,
                brand: "Samsung",
                modelNumber: "SM-S911B"
            });
        }

        await Inventory.findOneAndUpdate(
            { product: s23._id, warehouse: warehouse._id },
            { quantity: 100 },
            { upsert: true }
        );

        // Simulate low sales (3 units in 30 days = 0.1/day velocity)
        await Sale.create({
            items: [{ product: s23._id, quantity: 3, price: 70000 }],
            totalAmount: 210000,
            warehouse: warehouse._id,
            paymentMethod: "UPI",
            invoiceNumber: `INV-ANALYTICS-2-${Date.now()}`
        });

        // 3. Run Analytics
        console.log("\n--- Testing Predictive Stockouts ---");
        const predictions = await AnalyticsService.getStockoutPredictions();
        const iphonePrediction = predictions.find(p => p.name === "iPhone 15");

        if (iphonePrediction) {
            console.log(`✅ iPhone 15 Prediction: Stockout in ${iphonePrediction.daysRemaining} days (Velocity: ${iphonePrediction.dailyVelocity}/day)`);
        } else {
            console.log("❌ iPhone 15 Prediction failed.");
        }

        console.log("\n--- Testing ABC Analysis ---");
        const abc = await AnalyticsService.getABCAnalysis();
        const iphoneClass = abc.find(p => p.name === "iPhone 15");
        const s23Class = abc.find(p => p.name === "Galaxy S23");

        if (iphoneClass && iphoneClass.category === "A") {
            console.log("✅ ABC Analysis: iPhone 15 categorized as 'A' (High Revenue)");
        } else {
            console.log(`❌ ABC categorization mismatch for iPhone. Category: ${iphoneClass?.category}`);
        }

        if (s23Class && s23Class.category === "C") {
            console.log("✅ ABC Analysis: Galaxy S23 categorized as 'C' (Low Revenue)");
        } else {
            console.log(`❌ ABC categorization mismatch for S23. Category: ${s23Class?.category}`);
        }

        await mongoose.disconnect();
        console.log("\nPhase 4 verification completed.");
    } catch (error) {
        console.error("❌ Verification failed:", error);
        process.exit(1);
    }
};

verify();
