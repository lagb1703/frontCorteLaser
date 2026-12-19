import { z } from "zod"

export const bendInfoSchema = z.object({
    part: z.number(),
    bendLineIndex: z.number(),
    occurrence: z.number(),
    nodeId: z.string(),
    parentId: z.string().nullable().optional(),
    start: z.array(z.number()),
    end: z.array(z.number()),
    bendPivot: z.array(z.number()),
    axis: z.array(z.number()),
    length: z.number(),
    angle: z.number(),
})

export const priceSchema = z.object({
    price: z.number().min(0),
    area: z.number().min(0).optional(),
    perimeter: z.number().min(0).optional(),
    blends: z.number().optional(),
    folds: z.number().optional(),
    foldDegrees: z.number().optional(),
    foldLength: z.number().optional(),
    bends: z.array(bendInfoSchema).optional(),
})

export type PriceResponse = z.infer<typeof priceSchema>