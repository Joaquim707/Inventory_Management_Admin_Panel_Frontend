import mongoose from "mongoose";

const serviceRequestSchema = new mongoose.Schema(
    {
        type: {
            type: String,
            enum: ["INSTALLATION", "AMC", "REPAIR"],
            required: true,
            index: true,
        },
        status: {
            type: String,
            enum: ["PENDING", "ASSIGNED", "COMPLETED", "CANCELLED"],
            default: "PENDING",
            index: true,
        },
        product: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Product",
            required: true,
        },
        sale: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Sale",
            required: true,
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
        technician: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            index: true,
        },
        scheduledDate: Date,
        completedDate: Date,
        notes: String,
        serialNumber: String,
    },
    { timestamps: true }
);

export default mongoose.model("ServiceRequest", serviceRequestSchema);
