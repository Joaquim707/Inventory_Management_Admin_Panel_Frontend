import { z } from "zod";

export const warehouseSchema = z.object({
    body: z.object({
        name: z.string().min(1, "Name is required"),
        location: z.string().min(1, "Location is required"),
        active: z.boolean().optional(),
    })
});

export const updateWarehouseSchema = z.object({
    body: warehouseSchema.shape.body.partial(),
    params: z.object({
        id: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid ID format")
    })
});
