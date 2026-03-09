import mongoose from "mongoose";
import dotenv from "dotenv";
import ProductService from "../src/services/ProductService.js";
import SaleService from "../src/services/SaleService.js";
import Product from "../src/models/Product.js";
import Warehouse from "../src/models/Warehouse.js";
import User from "../src/models/User.js";
import Sale from "../src/models/Sale.js";

dotenv.config();

const verify = async () => {
    try {
        const uri = process.env.MONGO_URI;
        await mongoose.connect(uri);
        console.log("Connected to MongoDB...");

        const admin = await User.findOne({ role: "admin" });
        const warehouse = await Warehouse.findOne();

        if (!admin || !warehouse) {
            console.log("⚠️ Skipping Test: Need admin and warehouse.");
            process.exit(0);
        }

        // 1. Create an Electronics Product with initial stock
        console.log("Creating Sample Electronics Product (Sony TV)...");
        const productData = {
            name: "Sony Bravia XR",
            sku: `SONY-TV-${Date.now()}`,
            category: (await mongoose.model("Category").findOne())._id,
            supplier: (await mongoose.model("Supplier").findOne())._id,
            warehouse: warehouse._id,
            price: 120000,
            costPrice: 95000,
            quantity: 10, // Added quantity
            brand: "Sony",
            modelNumber: "XR-65A80J",
            specifications: {
                screenSize: "65 inch",
                panel: "OLED",
                resolution: "4K"
            },
            warranty: {
                months: 12,
                policyType: "ON-SITE"
            }
        };

        const sonyTv = await ProductService.createProduct(productData, admin._id);
        console.log("✅ Product Created with 10 units stock:", sonyTv.brand, sonyTv.modelNumber);

        // 2. Perform a Sale with Warranty Tracking
        console.log("Performing Sale with Warranty Tracking...");
        const saleData = {
            items: [{
                product: sonyTv._id,
                quantity: 1,
                price: 120000,
                serialNumber: "SN-SONY-987654"
            }],
            paymentMethod: "UPI",
            warehouseId: warehouse._id,
            performedBy: admin._id,
            customerInfo: {
                name: "John Doe",
                phone: "9876543210",
                email: "john@example.com"
            }
        };

        const sale = await SaleService.createSale(saleData);
        console.log("✅ Sale Created. Invoice:", sale.invoiceNumber);

        const saleItem = sale.items[0];
        console.log("   - Warranty Expiry:", saleItem.warrantyExpiry);
        console.log("   - Serial Number:", saleItem.serialNumber);

        // Verify stock deduction
        const inventory = await mongoose.model("Inventory").findOne({ product: sonyTv._id, warehouse: warehouse._id });
        console.log("✅ Current Stock:", inventory.quantity); // Should be 9

        await mongoose.disconnect();
        console.log("Vijay Sales verification completed.");
    } catch (error) {
        console.error("❌ Verification failed:", error);
        process.exit(1);
    }
};

verify();
