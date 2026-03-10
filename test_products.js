import mongoose from 'mongoose';
import dotenv from 'dotenv';
import ProductService from './src/services/ProductService.js';
import Product from './src/models/Product.js';
import './src/models/Categories.js';
import './src/models/Supplier.js';
import './src/models/Warehouse.js';
import './src/models/Inventory.js';

dotenv.config();

async function test() {
    try {
        console.log('Connecting to MongoDB...');
        await mongoose.connect(process.env.MONGO_URI);
        console.log('Connected.');

        const count = await Product.countDocuments();
        console.log('Total products in DB:', count);

        console.log('Testing getAllProducts with pagination=false...');
        const result1 = await ProductService.getAllProducts({ pagination: 'false' });
        console.log('Result 1 products length:', result1.products.length);
        console.log('Pagination info:', result1.pagination);

        console.log('Testing getAllProducts with standard pagination...');
        const result2 = await ProductService.getAllProducts({ page: 1, limit: 10 });
        console.log('Result 2 products length:', result2.products.length);

        process.exit(0);
    } catch (error) {
        console.error('Error during test:', error);
        process.exit(1);
    }
}

test();
