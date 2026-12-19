import { TIERS, type CommunityPerson, type Tier } from "../../src/lib/types"
import type { Env } from "./types"

export async function getCommunityTierlist(
  db: Env["DB"],
): Promise<CommunityPerson[]> {
  const rows = await db
    .prepare(
      `SELECT p.id, p.slug, p.name, p.photo_url, p.regular_appearances,
              p.star_appearances, e.tier, COUNT(*) AS count
       FROM tierlist_entries e
       JOIN people p ON p.id = e.person_id
       GROUP BY p.id, e.tier`,
    )
    .all<{
      id: string
      slug: string
      name: string
      photo_url: string | null
      regular_appearances: number
      star_appearances: number
      tier: Tier
      count: number
    }>()

  const byPerson = new Map<string, CommunityPerson>()

  for (const row of rows.results) {
    let entry = byPerson.get(row.id)
    if (!entry) {
      entry = {
        person: {
          id: row.id,
          slug: row.slug,
          name: row.name,
          photo_url: row.photo_url,
          regular_appearances: row.regular_appearances,
          star_appearances: row.star_appearances,
        },
        counts: { S: 0, A: 0, B: 0, C: 0, D: 0 },
        top_tier: null,
        total: 0,
      }
      byPerson.set(row.id, entry)
    }

    entry.counts[row.tier] = row.count
    entry.total += row.count
  }

  return [...byPerson.values()]
    .map((entry) => ({
      ...entry,
      top_tier: TIERS.reduce<Tier | null>(
        (best, tier) =>
          best === null || entry.counts[tier] > entry.counts[best]
            ? tier
            : best,
        null,
      ),
    }))
    .sort(
      (a, b) =>
        b.total - a.total || a.person.name.localeCompare(b.person.name, "es"),
    )
}
