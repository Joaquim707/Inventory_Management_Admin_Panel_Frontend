import mongoose from "mongoose";

const auditLogSchema = new mongoose.Schema(
    {
        action: {
            type: String,
            required: true,
            enum: ["CREATE", "UPDATE", "DELETE", "ADJUST", "TRANSFER"],
            index: true,
        },
        modelName: {
            type: String,
            required: true,
            index: true,
        },
        documentId: {
            type: mongoose.Schema.Types.ObjectId,
            required: true,
            index: true,
        },
        performedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true,
        },
        oldValues: {
            type: mongoose.Schema.Types.Mixed,
        },
        newValues: {
            type: mongoose.Schema.Types.Mixed,
        },
        reason: {
            type: String,
            trim: true,
        },
        ipAddress: String,
        userAgent: String,
    },
    { timestamps: true }
);

// Optimize for time-based research
auditLogSchema.index({ createdAt: -1 });

export default mongoose.model("AuditLog", auditLogSchema);
