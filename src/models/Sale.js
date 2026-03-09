import mongoose from "mongoose";

const saleSchema = new mongoose.Schema(
    {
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
                price: {
                    type: Number,
                    required: true,
                },
                serialNumber: {
                    type: String,
                    trim: true,
                },
                warrantyExpiry: Date,
            }
        ],

        totalAmount: {
            type: Number,
            required: true,
        },

        paymentMethod: {
            type: String,
            enum: ["CASH", "CARD", "UPI", "FINANCE"],
            default: "CASH",
        },
        financeDetails: {
            provider: String, // Bajaj, HDFC, etc
            loanAmount: Number,
            downPayment: Number,
            loanId: String,
            approvalStatus: {
                type: String,
                enum: ["PENDING", "APPROVED", "REJECTED"],
                default: "PENDING"
            }
        },
        warehouse: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Warehouse",
            required: true,
        },
        customerInfo: {
            name: String,
            phone: String,
            email: String,
            address: String,
        },
        invoiceNumber: {
            type: String,
            unique: true,
        },
    },
    { timestamps: true }
);

export default mongoose.model("Sale", saleSchema);
