import mongoose from "mongoose";

const purchaseOrderSchema = new mongoose.Schema(
    {
        supplier: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Supplier",
            required: true,
            index: true,
        },
        items: [
            {
                product: {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: "Product",
                    required: true,
                },
                quantity: {
                    type: Number,
                    required: true,
                    min: 1,
                },
                estimatedCost: {
                    type: Number,
                    required: true,
                }
            }
        ],
        totalEstimatedAmount: {
            type: Number,
            required: true,
        },
        status: {
            type: String,
            enum: ["DRAFT", "SENT", "COMPLETED", "CANCELLED"],
            default: "DRAFT",
            index: true,
        },
        poNumber: {
            type: String,
            unique: true,
            required: true,
        },
        notes: String,
        performedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
        }
    },
    { timestamps: true }
);

export default mongoose.model("PurchaseOrder", purchaseOrderSchema);
