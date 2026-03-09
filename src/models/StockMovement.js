import mongoose from "mongoose";

const stockMovementSchema = new mongoose.Schema(
    {
        product: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Product",
            required: true,
            index: true,
        },
        warehouse: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Warehouse",
            required: true,
            index: true,
        },
        type: {
            type: String,
            enum: ["IN", "OUT", "ADJUSTMENT", "TRANSFER"],
            required: true,
        },
        quantity: {
            type: Number,
            required: true,
        },
        reason: {
            type: String,
            trim: true,
        },
        performedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        referenceId: {
            type: mongoose.Schema.Types.ObjectId,
            // Could link to Purchase or Sale ID
        }
    },
    { timestamps: true }
);

// Optimize for reports
stockMovementSchema.index({ createdAt: -1 });

export default mongoose.model("StockMovement", stockMovementSchema);
