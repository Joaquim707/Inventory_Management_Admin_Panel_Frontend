import mongoose from "mongoose";

const inventorySchema = new mongoose.Schema(
    {
        product: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Product",
            required: true,
        },
        warehouse: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Warehouse",
            required: true,
        },
        quantity: {
            type: Number,
            default: 0,
        },
        minStockLevel: {
            type: Number,
            default: 5,
        },
    },
    { timestamps: true }
);

// Unique per warehouse + product
inventorySchema.index({ product: 1, warehouse: 1 }, { unique: true });

export default mongoose.model("Inventory", inventorySchema);