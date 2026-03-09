import { z } from "zod";

export const productSchema = z.object({
    body: z.object({
        name: z.string().min(1, "Name is required"),
        sku: z.string().min(3, "SKU must be at least 3 characters"),
        category: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid category ID"),
        supplier: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid supplier ID"),
        warehouse: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid warehouse ID"),
        price: z.number().min(0),
        costPrice: z.number().min(0).optional(),
        minStockLevel: z.number().min(0).optional(),
        quantity: z.number().min(0).optional(),
        brand: z.string().optional(),
        modelNumber: z.string().optional(),
        specifications: z.record(z.any()).optional(),
        warranty: z.object({
            months: z.number().min(0),
            policyType: z.enum(["ON-SITE", "CARRY-IN", "NONE"])
        }).optional(),
        images: z.array(z.string()).optional(),
        requiresInstallation: z.boolean().optional(),
        amcIntervalMonths: z.number().min(0).optional(),
    })
});

export const purchaseSchema = z.object({
    body: z.object({
        warehouseId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid warehouse ID"),
        supplier: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid supplier ID"),
        items: z.array(z.object({
            product: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid product ID"),
            quantity: z.number().positive("Quantity must be positive"),
            costPrice: z.number().positive("Cost price must be positive")
        })).min(1, "At least one item is required"),
        invoiceNumber: z.string().optional(),
        shippingCharges: z.number().min(0).optional(),
        taxAmount: z.number().min(0).optional(),
        otherCharges: z.number().min(0).optional(),
    })
});

export const saleSchema = z.object({
    body: z.object({
        warehouseId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid warehouse ID"),
        items: z.array(z.object({
            product: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid product ID"),
            quantity: z.number().positive("Quantity must be positive"),
            price: z.number().positive("Price must be positive"),
            serialNumber: z.string().optional()
        })).min(1, "At least one item is required"),
        paymentMethod: z.enum(["CASH", "CARD", "UPI", "FINANCE"]).optional(),
        financeDetails: z.object({
            provider: z.string(),
            loanAmount: z.number(),
            downPayment: z.number(),
            loanId: z.string(),
            approvalStatus: z.enum(["PENDING", "APPROVED", "REJECTED"]).optional()
        }).optional(),
        customerInfo: z.object({
            name: z.string(),
            phone: z.string(),
            email: z.string().email().optional(),
            address: z.string().optional()
        }).optional(),
    })
});
export const lowStockQuerySchema = z.object({
    query: z.object({
        category: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid category ID").optional(),
        page: z.string().optional(),
        limit: z.string().optional(),
    })
});
