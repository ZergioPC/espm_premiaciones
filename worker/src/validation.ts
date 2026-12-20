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

export const createTeamSchema = z.strictObject({
  author: z.string().trim().min(1).max(80),
  top: z.string().min(1),
  jg: z.string().min(1),
  mid: z.string().min(1),
  adc: z.string().min(1),
  support: z.string().min(1),
  head_coach: z.string().min(1),
  assistant_coach: z.string().min(1).nullable().optional(),
})
