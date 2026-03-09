import mongoose from "mongoose";
import dotenv from "dotenv";
import PurchaseService from "../src/services/PurchaseService.js";
import SaleService from "../src/services/SaleService.js";
import AnalyticsService from "../src/services/AnalyticsService.js";
import Product from "../src/models/Product.js";
import Supplier from "../src/models/Supplier.js";
import Warehouse from "../src/models/Warehouse.js";
import User from "../src/models/User.js";
import Categories from "../src/models/Categories.js";

dotenv.config();

const verify = async () => {
    try {
        const uri = process.env.MONGO_URI;
        await mongoose.connect(uri);
        console.log("Connected to MongoDB for Phase 5 Verification...");

        const admin = await User.findOne({ role: "admin" });
        const warehouse = await Warehouse.findOne();
        const supplier = await Supplier.findOne();
        const category = await Categories.findOne();

        if (!admin || !warehouse || !supplier || !category) {
            console.log("⚠️ Skipping Test: Need admin, warehouse, supplier, and category.");
            process.exit(0);
        }

        // 1. Test Landed Cost Calculation
        console.log("\n--- Testing Landed Cost Management ---");
        let product = await Product.findOne({ name: "Finance Test Product" });
        if (!product) {
            console.log("Creating new test product...");
            product = await Product.create({
                name: "Finance Test Product",
                sku: `FIN-TEST-${Date.now()}`,
                category: category._id,
                supplier: supplier._id,
                warehouse: warehouse._id,
                price: 1500,
                costPrice: 1000,
                brand: "Generic",
                modelNumber: "FT-001",
                isActive: true
            });
        }
        console.log(`Using product: ${product.name} (${product._id})`);

        console.log("Creating purchase with extra charges...");
        const purchase = await PurchaseService.createPurchase({
            warehouseId: warehouse._id,
            supplier: supplier._id,
            items: [{
                product: product._id,
                quantity: 10,
                costPrice: 1000
            }],
            shippingCharges: 500,
            taxAmount: 180,
            otherCharges: 20,
            invoiceNumber: `PUR-FIN-${Date.now()}`,
            performedBy: admin._id
        });

        console.log(`✅ Purchase Created. Landed Total: ${purchase.landedTotalAmount}`);
        const itemLanded = purchase.items[0].landedCost;
        console.log(`✅ Item Landed Cost: ${itemLanded} (Expected: 1070)`);

        // 2. Test EMI/Financing Sale
        console.log("\n--- Testing EMI/Financing Tracking ---");
        console.log("Creating sale with financing...");
        const sale = await SaleService.createSale({
            warehouseId: warehouse._id,
            items: [{
                product: product._id,
                quantity: 1,
                price: 1500
            }],
            paymentMethod: "FINANCE",
            customerInfo: {
                name: "EMI Customer",
                phone: "9876543210"
            },
            financeDetails: {
                provider: "Bajaj",
                loanAmount: 1200,
                downPayment: 300,
                loanId: "BAJAJ123456",
                approvalStatus: "APPROVED"
            },
            performedBy: admin._id
        });

        console.log(`✅ Financing Sale Created. Invoice: ${sale.invoiceNumber}`);
        console.log(`✅ Finance Provider: ${sale.financeDetails.provider}`);

        // 3. Test Analytics
        console.log("\n--- Testing Financial Analytics ---");
        const kpis = await AnalyticsService.getDashboardKPIs();
        console.log(`✅ KPIs: totalLanded: ${kpis.totalLanded}, trueNetFlow: ${kpis.trueNetFlow}`);

        const financeReport = await AnalyticsService.getFinancingReport();
        console.log(`Finance stats count: ${financeReport.length}`);
        const bajaj = financeReport.find(r => r._id === "Bajaj");
        if (bajaj) {
            console.log(`✅ Finance Report found Bajaj: ${bajaj.count} sales, Total Loan: ${bajaj.totalLoan}`);
        } else {
            console.log("❌ Finance Report failed to find Bajaj.");
        }

        await mongoose.disconnect();
        console.log("\nPhase 5 verification completed.");
    } catch (error) {
        console.error("❌ Verification failed:", error.message);
        if (error.errors) {
            Object.keys(error.errors).forEach(key => {
                console.error(`Validation Error [${key}]: ${error.errors[key].message}`);
            });
        }
        process.exit(1);
    }
};

verify();
