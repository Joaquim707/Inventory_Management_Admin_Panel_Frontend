import mongoose from "mongoose";

const purchaseSchema = new mongoose.Schema(
    {
        supplier: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Supplier",
            required: true,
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
                },
                costPrice: {
                    type: Number,
                    required: true,
                },
                landedCost: {
                    type: Number,
                    default: 0
                }
            }
        ],
        shippingCharges: {
            type: Number,
            default: 0
        },
        taxAmount: {
            type: Number,
            default: 0
        },
        otherCharges: {
            type: Number,
            default: 0
        },
        landedTotalAmount: {
            type: Number,
            default: 0
        },

        totalAmount: {
            type: Number,
            required: true,
        },

        invoiceNumber: {
            type: String,
        }

    },
    { timestamps: true }
);

export default mongoose.model("Purchase", purchaseSchema);
