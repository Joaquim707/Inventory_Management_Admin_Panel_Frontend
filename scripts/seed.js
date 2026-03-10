import mongoose from "mongoose";
import dotenv from "dotenv";
import connectDB from "../src/config/db.js";

// Models
import User from "../src/models/User.js";
import Category from "../src/models/Categories.js";
import SubCategory from "../src/models/SubCategory.js";
import Supplier from "../src/models/Supplier.js";
import Warehouse from "../src/models/Warehouse.js";
import Product from "../src/models/Product.js";
import Inventory from "../src/models/Inventory.js";
import Purchase from "../src/models/Purchase.js";
import Sale from "../src/models/Sale.js";
import StockMovement from "../src/models/StockMovement.js";

dotenv.config();

const seedDB = async () => {
    try {
        await connectDB();
        console.log("Connected to MongoDB for seeding...");

        // Helper to get random number
        const randomInt = (max) => Math.floor(Math.random() * max);

        // 1. Create Users
        console.log("Creating users...");
        let adminUser = await User.findOne({ email: "admin@seed.com" });
        if (!adminUser) {
            adminUser = await User.create({
                name: "Seed Admin",
                email: "admin@seed.com",
                password: "password123",
                role: "admin",
                active: true
            });
        }

        const users = [adminUser];
        for (let i = 1; i <= 10; i++) {
            const user = await User.create({
                name: `Staff Member ${i}`,
                email: `staff${i}@seed.com`,
                password: "password123",
                role: i % 3 === 0 ? "manager" : "staff",
                active: true
            }).catch(e => null); // Ignore if exists
            if (user) users.push(user);
        }

        // 2. Create Categories & Subcategories
        console.log("Creating categories...");
        const categories = [];
        const categoryNames = ["Electronics", "Furniture", "Apparel", "Home Appliances", "Kitchenware"];
        for (const name of categoryNames) {
            const cat = await Category.create({ name }).catch(e => Category.findOne({ name }));
            categories.push(cat);
            for (let i = 1; i <= 3; i++) {
                await SubCategory.create({
                    name: `${name} Sub ${i}`,
                    category: cat._id
                }).catch(e => null);
            }
        }

        // 3. Create Suppliers & Warehouses
        console.log("Creating suppliers and warehouses...");
        const suppliers = [];
        for (let i = 1; i <= 10; i++) {
            const sup = await Supplier.create({
                name: `Supplier ${i}`,
                contactPerson: `Contact ${i}`,
                phone: `555-010${i}`,
                email: `supplier${i}@example.com`,
                address: `${i} Industrial Way`
            }).catch(e => Supplier.findOne({ name: `Supplier ${i}` }));
            suppliers.push(sup);
        }

        const warehouses = [];
        const cities = ["New York", "Los Angeles", "Chicago", "Houston", "Phoenix"];
        for (let i = 1; i <= 10; i++) {
            const wh = await Warehouse.create({
                name: `Warehouse-${cities[i % 5]}-${i}`,
                location: cities[i % 5],
                active: true
            }).catch(e => Warehouse.findOne({ name: `Warehouse-${cities[i % 5]}-${i}` }));
            warehouses.push(wh);
        }

        // 4. Create Products
        console.log("Creating products...");
        const products = [];
        for (let i = 1; i <= 20; i++) {
            const prod = await Product.create({
                name: `Product ${i}`,
                sku: `SKU-${i}-${Date.now().toString().slice(-4)}`,
                category: categories[randomInt(categories.length)]._id,
                price: 100 + randomInt(1000),
                costPrice: 50 + randomInt(500),
                supplier: suppliers[randomInt(suppliers.length)]._id,
                warehouse: warehouses[randomInt(warehouses.length)]._id,
                brand: "Generic Brand",
                modelNumber: `M-${i}`,
                specifications: { "Type": "Demo", "Version": i.toString() },
                warranty: { months: 12, policyType: "CARRY-IN" },
                isActive: true
            });
            products.push(prod);
        }

        // 5. Create Inventory & Movements
        console.log("Creating inventory...");
        for (const prod of products) {
            const inv = await Inventory.create({
                product: prod._id,
                warehouse: prod.warehouse,
                quantity: 10 + randomInt(100),
                minStockLevel: 5
            });

            await StockMovement.create({
                product: prod._id,
                warehouse: prod.warehouse,
                type: "IN",
                quantity: inv.quantity,
                reason: "Initial Seeding",
                performedBy: adminUser._id
            });
        }

        // 6. Create Purchases
        console.log("Creating purchases...");
        for (let i = 1; i <= 10; i++) {
            const randomProducts = products.slice(0, 3);
            await Purchase.create({
                supplier: suppliers[randomInt(suppliers.length)]._id,
                items: randomProducts.map(p => ({
                    product: p._id,
                    quantity: 5 + randomInt(10),
                    costPrice: p.costPrice,
                    landedCost: p.costPrice + 5
                })),
                shippingCharges: 50,
                taxAmount: 20,
                totalAmount: 1000 + randomInt(5000),
                invoiceNumber: `PUR-INV-${Date.now()}-${i}`
            });
        }

        // 7. Create Sales
        console.log("Creating sales...");
        for (let i = 1; i <= 15; i++) {
            const randomProduct = products[randomInt(products.length)];
            await Sale.create({
                items: [{
                    product: randomProduct._id,
                    quantity: 1 + randomInt(3),
                    price: randomProduct.price,
                    serialNumber: `SN-${Date.now()}-${i}`
                }],
                totalAmount: randomProduct.price * 2,
                paymentMethod: i % 2 === 0 ? "CARD" : "CASH",
                warehouse: warehouses[randomInt(warehouses.length)]._id,
                customerInfo: {
                    name: `Customer ${i}`,
                    phone: `555-099${i}`,
                    email: `customer${i}@test.com`
                },
                invoiceNumber: `SAL-INV-${Date.now()}-${i}`
            });
        }

        console.log("Seeding complete! Successfully added 10+ entries across all collections.");
        process.exit(0);

    } catch (error) {
        console.error("Error during seeding:", error);
        process.exit(1);
    }
};

seedDB();
