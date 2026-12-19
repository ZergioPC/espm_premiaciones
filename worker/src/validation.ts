import { z } from "zod"

export const tierSchema = z.enum(["S", "A", "B", "C", "D"])

export const createTierlistSchema = z.strictObject({
  entries: z
    .array(
      z.strictObject({
        person_id: z.string().min(1),
        tier: tierSchema,
      }),
    )
    .max(100),
})
