import type { PodiumEntry, Person, RecapStats } from "./types"

type AppearanceField = "regular_appearances" | "star_appearances"

// data.txt ya separa ambas cuentas: los totales de la primera lista son
// apariciones regulares y las estelares se listan aparte. No se restan:
// Fernando Cardenete tiene 29 regulares y 31 estelares, por lo que restar
// daría un número negativo.
function compareBy(field: AppearanceField, a: Person, b: Person): number {
  return b[field] - a[field] || a.name.localeCompare(b.name, "es")
}

export function topBy(
  people: Person[],
  field: AppearanceField,
  limit = 5,
): PodiumEntry[] {
  return [...people]
    .sort((a, b) => compareBy(field, a, b))
    .slice(0, limit)
    .map((person) => ({ person, appearances: person[field] }))
}

export function getRecapStats(people: Person[]): RecapStats {
  return {
    totalPeople: people.length,
    totalRegularAppearances: people.reduce(
      (total, person) => total + person.regular_appearances,
      0,
    ),
    totalStarAppearances: people.reduce(
      (total, person) => total + person.star_appearances,
      0,
    ),
    topRegular: topBy(people, "regular_appearances"),
    topStar: topBy(people, "star_appearances"),
  }
}
