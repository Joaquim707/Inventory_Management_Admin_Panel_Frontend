import mongoose from "mongoose";

const productSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, "Product name is required"],
        trim: true,
        index: true,
    },
    sku: {
        type: String,
        required: [true, "SKU is required"],
        unique: true,
        trim: true,
        index: true,
    },
    category: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Category",
        required: [true, "Category is required"],
        index: true,
    },
    price: {
        type: Number,
        required: [true, "Selling price is required"],
        min: [0, "Price cannot be negative"],
    },
    costPrice: {
        type: Number,
        required: [true, "Cost price is required"],
        min: [0, "Cost price cannot be negative"],
        default: 0,
    },
    supplier: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Supplier",
        required: [true, "Supplier is required"],
        index: true,
    },
    warehouse: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Warehouse",
        required: [true, "Warehouse is required"],
        index: true,
    },
    brand: {
        type: String,
        trim: true,
        index: true,
    },
    modelNumber: {
        type: String,
        trim: true,
        index: true,
    },
    specifications: {
        type: Map,
        of: mongoose.Schema.Types.Mixed,
        default: {},
    },
    warranty: {
        months: { type: Number, default: 0 },
        policyType: { type: String, enum: ["ON-SITE", "CARRY-IN", "NONE"], default: "NONE" },
    },
    images: [String],
    requiresInstallation: {
        type: Boolean,
        default: false,
    },
    amcIntervalMonths: {
        type: Number,
        default: 0,
    },
    isActive: {
        type: Boolean,
        default: true,
    },
},
    {
        timestamps: true,
        toJSON: { virtuals: true },
        toObject: { virtuals: true }
    }
);

// Optimize search by name and SKU
productSchema.index({ name: 'text', sku: 'text' });

export default mongoose.model("Product", productSchema);