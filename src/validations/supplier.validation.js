import { z } from "zod";

export const supplierSchema = z.object({
    body: z.object({
        name: z.string().min(1, "Name is required"),
        contactPerson: z.string().optional(),
        phone: z.string().optional(),
        email: z.string().email("Invalid email").optional().or(z.literal("")),
        address: z.string().optional(),
        active: z.boolean().optional(),
    })
});

export const updateSupplierSchema = z.object({
    body: supplierSchema.shape.body.partial(),
    params: z.object({
        id: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid ID format")
    })
});
