import mongoose from "mongoose";

const supplierSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            unique: true,
        },
        contactPerson: String,
        phone: String,
        email: {
            type: String,
            unique: true,
            sparse: true, // Allow multiple null/undefined values if email is optional
        },
        address: String,
        active: {
            type: Boolean,
            default: true,
        },
    },
    { timestamps: true }
);

export default mongoose.model("Supplier", supplierSchema);