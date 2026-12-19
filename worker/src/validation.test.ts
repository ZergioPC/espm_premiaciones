import { describe, expect, it } from "vitest"
import { createTeamSchema, createTierlistSchema } from "./validation"

const validTeam = {
  name: "Los Tiburones",
  top: "toad",
  jg: "bukstrike",
  mid: "mharoder",
  adc: "mfreak",
  support: "blob",
  head_coach: "kharasu",
}

describe("createTierlistSchema", () => {
  it("acepta entradas válidas", () => {
    const result = createTierlistSchema.safeParse({
      entries: [
        { person_id: "toad", tier: "S" },
        { person_id: "blob", tier: "A" },
      ],
    })

    expect(result.success).toBe(true)
  })

  it("rechaza tiers desconocidos", () => {
    const result = createTierlistSchema.safeParse({
      entries: [{ person_id: "toad", tier: "Z" }],
    })

    expect(result.success).toBe(false)
  })

  it("rechaza campos extra", () => {
    const result = createTierlistSchema.safeParse({
      entries: [{ person_id: "toad", tier: "S" }],
      vote_count: 5,
    })

    expect(result.success).toBe(false)
  })
})

describe("createTeamSchema", () => {
  it("acepta un equipo sin asistente", () => {
    expect(createTeamSchema.safeParse(validTeam).success).toBe(true)
  })

  it("acepta assistant_coach como null", () => {
    expect(
      createTeamSchema.safeParse({ ...validTeam, assistant_coach: null })
        .success,
    ).toBe(true)
  })

  it("rechaza un rol obligatorio faltante", () => {
    const { top: _top, ...withoutTop } = validTeam
    expect(createTeamSchema.safeParse(withoutTop).success).toBe(false)
  })

  it("rechaza nombre vacío", () => {
    expect(
      createTeamSchema.safeParse({ ...validTeam, name: "" }).success,
    ).toBe(false)
  })

  it("rechaza campos extra", () => {
    expect(
      createTeamSchema.safeParse({ ...validTeam, votes: 10 }).success,
    ).toBe(false)
  })
})
