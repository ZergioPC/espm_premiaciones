import { people } from "../../src/data/people"
import type { Env, PersonRow } from "./types"

let seedPromise: Promise<void> | undefined

async function seed(db: Env["DB"]): Promise<void> {
  const statements = people.map((person) =>
    db
      .prepare(
        "INSERT OR IGNORE INTO people (id, slug, name, photo_url, regular_appearances, star_appearances) VALUES (?, ?, ?, ?, ?, ?)",
      )
      .bind(
        person.id,
        person.slug,
        person.name,
        person.photo_url,
        person.regular_appearances,
        person.star_appearances,
      ),
  )

  await db.batch(statements)
}

export function ensureSeeded(db: Env["DB"]): Promise<void> {
  if (!seedPromise) {
    seedPromise = seed(db).catch((error: unknown) => {
      seedPromise = undefined
      throw error
    })
  }

  return seedPromise
}

export async function getPeople(db: Env["DB"]): Promise<PersonRow[]> {
  await ensureSeeded(db)

  const result = await db
    .prepare(
      "SELECT id, slug, name, photo_url, regular_appearances, star_appearances FROM people ORDER BY regular_appearances DESC, name ASC",
    )
    .all<PersonRow>()

  return result.results
}
