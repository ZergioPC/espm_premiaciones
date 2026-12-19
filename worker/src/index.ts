import { Hono } from "hono"
import { cors } from "hono/cors"
import {
  ROLE_KEYS,
  TIERS,
  type CommunityPerson,
  type Tier,
} from "../../src/lib/types"
import { getRecapStats } from "../../src/lib/stats"
import { enforceRateLimit, getVoterId, rateLimitKey } from "./auth"
import { getPeople } from "./seed"
import { countTeamVotes, getTeam, getTeams } from "./teams"
import type { Env } from "./types"
import { createTeamSchema, createTierlistSchema } from "./validation"

const app = new Hono<{ Bindings: Env }>()

app.use(
  "/api/*",
  cors({
    origin: (origin, c) => {
      const allowed = c.env.FRONTEND_ORIGIN ?? "http://localhost:5173"
      return !origin || origin === allowed ? allowed : ""
    },
    credentials: true,
  }),
)

app.get("/api/health", (c) => c.json({ ok: true }))

app.get("/api/me", async (c) => {
  const voterId = await getVoterId(c)
  return c.json({ voter_id: voterId })
})

app.get("/api/people", async (c) => {
  return c.json(await getPeople(c.env.DB))
})

app.get("/api/recap", async (c) => {
  return c.json(getRecapStats(await getPeople(c.env.DB)))
})

app.post("/api/tierlists", async (c) => {
  const voterId = await getVoterId(c)

  if (
    !(await enforceRateLimit(
      c.env.DB,
      await rateLimitKey(c, voterId),
      20,
    ))
  ) {
    return c.json({ error: "Demasiadas peticiones" }, 429)
  }

  let body: unknown
  try {
    body = await c.req.json()
  } catch {
    return c.json({ error: "JSON inválido" }, 400)
  }

  const parsed = createTierlistSchema.safeParse(body)
  if (!parsed.success) {
    return c.json({ error: "Tierlist inválida" }, 400)
  }

  const entries = parsed.data.entries
  const ids = entries.map((entry) => entry.person_id)
  if (new Set(ids).size !== ids.length) {
    return c.json({ error: "Una persona no puede aparecer dos veces" }, 400)
  }

  const validIds = new Set((await getPeople(c.env.DB)).map((person) => person.id))
  if (ids.some((id) => !validIds.has(id))) {
    return c.json({ error: "Persona desconocida" }, 400)
  }

  const now = new Date().toISOString()
  const existing = await c.env.DB.prepare(
    "SELECT id FROM tierlists WHERE voter_id = ?",
  )
    .bind(voterId)
    .first<{ id: string }>()

  const id = existing?.id ?? crypto.randomUUID()
  const statements = []

  if (existing) {
    statements.push(
      c.env.DB.prepare(
        "UPDATE tierlists SET updated_at = ? WHERE id = ?",
      ).bind(now, id),
      c.env.DB.prepare(
        "DELETE FROM tierlist_entries WHERE tierlist_id = ?",
      ).bind(id),
    )
  } else {
    statements.push(
      c.env.DB.prepare(
        "INSERT INTO tierlists (id, voter_id, created_at, updated_at) VALUES (?, ?, ?, ?)",
      ).bind(id, voterId, now, now),
    )
  }

  for (const entry of entries) {
    statements.push(
      c.env.DB.prepare(
        "INSERT INTO tierlist_entries (tierlist_id, person_id, tier) VALUES (?, ?, ?)",
      ).bind(id, entry.person_id, entry.tier),
    )
  }

  await c.env.DB.batch(statements)
  return c.json({ id }, 201)
})

app.get("/api/tierlists/community", async (c) => {
  const rows = await c.env.DB.prepare(
    `SELECT p.id, p.slug, p.name, p.photo_url, p.regular_appearances,
            p.star_appearances, e.tier, COUNT(*) AS count
     FROM tierlist_entries e
     JOIN people p ON p.id = e.person_id
     GROUP BY p.id, e.tier`,
  ).all<{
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

  const community = [...byPerson.values()]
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

  return c.json(community)
})

app.get("/api/tierlists/:id", async (c) => {
  const id = c.req.param("id")
  const tierlist = await c.env.DB.prepare(
    "SELECT id, created_at, updated_at FROM tierlists WHERE id = ?",
  )
    .bind(id)
    .first<{ id: string; created_at: string; updated_at: string }>()

  if (!tierlist) {
    return c.json({ error: "Tierlist no encontrada" }, 404)
  }

  const entries = await c.env.DB.prepare(
    `SELECT e.person_id, e.tier, p.name, p.slug, p.photo_url
     FROM tierlist_entries e
     JOIN people p ON p.id = e.person_id
     WHERE e.tierlist_id = ?`,
  )
    .bind(id)
    .all<{
      person_id: string
      tier: Tier
      name: string
      slug: string
      photo_url: string | null
    }>()

  return c.json({ ...tierlist, entries: entries.results })
})

app.post("/api/teams", async (c) => {
  const voterId = await getVoterId(c)

  if (
    !(await enforceRateLimit(
      c.env.DB,
      await rateLimitKey(c, voterId),
      20,
    ))
  ) {
    return c.json({ error: "Demasiadas peticiones" }, 429)
  }

  let body: unknown
  try {
    body = await c.req.json()
  } catch {
    return c.json({ error: "JSON inválido" }, 400)
  }

  const parsed = createTeamSchema.safeParse(body)
  if (!parsed.success) {
    return c.json({ error: "Equipo inválido" }, 400)
  }

  const team = parsed.data
  const ids = ROLE_KEYS.map((key) => team[key]).filter(
    (id): id is string => Boolean(id),
  )

  if (new Set(ids).size !== ids.length) {
    return c.json({ error: "Una persona no puede ocupar dos roles" }, 400)
  }

  const validIds = new Set((await getPeople(c.env.DB)).map((person) => person.id))
  if (ids.some((id) => !validIds.has(id))) {
    return c.json({ error: "Persona desconocida" }, 400)
  }

  const id = crypto.randomUUID()
  await c.env.DB.prepare(
    `INSERT INTO teams (id, voter_id, name, top, jg, mid, adc, support, head_coach, assistant_coach, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      id,
      voterId,
      team.name,
      team.top,
      team.jg,
      team.mid,
      team.adc,
      team.support,
      team.head_coach,
      team.assistant_coach ?? null,
      new Date().toISOString(),
    )
    .run()

  return c.json({ id }, 201)
})

app.get("/api/teams", async (c) => {
  return c.json(await getTeams(c.env.DB))
})

app.get("/api/teams/:id", async (c) => {
  const team = await getTeam(c.env.DB, c.req.param("id"))
  if (!team) {
    return c.json({ error: "Equipo no encontrado" }, 404)
  }
  return c.json(team)
})

app.post("/api/teams/:id/vote", async (c) => {
  const teamId = c.req.param("id")
  const voterId = await getVoterId(c)

  if (
    !(await enforceRateLimit(
      c.env.DB,
      await rateLimitKey(c, voterId),
      20,
    ))
  ) {
    return c.json({ error: "Demasiadas peticiones" }, 429)
  }

  if (!(await getTeam(c.env.DB, teamId))) {
    return c.json({ error: "Equipo no encontrado" }, 404)
  }

  await c.env.DB.batch([
    c.env.DB.prepare(
      "DELETE FROM votes WHERE voter_id = ? AND target_type = 'team'",
    ).bind(voterId),
    c.env.DB.prepare(
      "INSERT INTO votes (id, voter_id, target_type, target_id, created_at) VALUES (?, ?, 'team', ?, ?)",
    ).bind(
      crypto.randomUUID(),
      voterId,
      teamId,
      new Date().toISOString(),
    ),
  ])

  return c.json({ count: await countTeamVotes(c.env.DB, teamId) })
})

app.notFound((c) => c.json({ error: "Not found" }, 404))
app.onError((error, c) => {
  console.error(error)
  return c.json({ error: "Internal server error" }, 500)
})

export default app
