import { z } from "zod";

export const kpiQuerySchema = z.object({
    query: z.object({
        startDate: z.string().datetime().optional(),
        endDate: z.string().datetime().optional(),
    }).refine(data => {
        if (data.startDate && data.endDate) {
            return new Date(data.startDate) <= new Date(data.endDate);
        }
        return true;
    }, {
        message: "startDate must be before or equal to endDate",
        path: ["startDate"]
    })
});

export const topProductsQuerySchema = z.object({
    query: z.object({
        limit: z.string().regex(/^\d+$/).transform(Number).optional().default("5"),
    })
});
