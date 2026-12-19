import { describe, expect, it } from "vitest"
import { people } from "../data/people"
import { getRecapStats, topBy } from "./stats"
import type { Person } from "./types"

const make = (
  id: string,
  name: string,
  regular_appearances: number,
  star_appearances = 0,
): Person => ({
  id,
  slug: id,
  name,
  regular_appearances,
  star_appearances,
  photo_url: null,
})

describe("topBy", () => {
  it("ordena por apariciones y desempata por nombre", () => {
    const result = topBy(
      [make("b", "B", 10), make("a", "A", 10), make("c", "C", 20)],
      "regular_appearances",
      2,
    )

    expect(result.map((entry) => entry.person.id)).toEqual(["c", "a"])
    expect(result.map((entry) => entry.appearances)).toEqual([20, 10])
  })

  it("respeta el límite", () => {
    const result = topBy(
      [make("a", "A", 3), make("b", "B", 2), make("c", "C", 1)],
      "regular_appearances",
      1,
    )

    expect(result).toHaveLength(1)
  })
})

describe("getRecapStats", () => {
  it("suma regulares y estelares sin restarlas", () => {
    const stats = getRecapStats([
      make("a", "A", 29, 31),
      make("b", "B", 10, 5),
    ])

    expect(stats.totalRegularAppearances).toBe(39)
    expect(stats.totalStarAppearances).toBe(36)
  })

  it("el ranking de regulares ignora las estelares", () => {
    const stats = getRecapStats([
      make("a", "A", 10, 31),
      make("b", "B", 20, 0),
    ])

    expect(stats.topRegular[0].person.id).toBe("b")
    expect(stats.topStar[0].person.id).toBe("a")
  })

  it("calcula las cifras de los datos semilla", () => {
    const stats = getRecapStats(people)

    expect(stats.totalPeople).toBe(48)
    expect(stats.totalRegularAppearances).toBe(995)
    expect(stats.totalStarAppearances).toBe(143)
    expect(stats.topRegular[0].person.id).toBe("toad")
    expect(stats.topStar[0].person.id).toBe("fernando-cardenete")
  })
})
