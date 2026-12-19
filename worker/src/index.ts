import { Hono } from "hono"
import { cors } from "hono/cors"
import { getRecapStats } from "../../src/lib/stats"
import { getVoterId } from "./auth"
import { getPeople } from "./seed"
import type { Env } from "./types"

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

app.notFound((c) => c.json({ error: "Not found" }, 404))
app.onError((error, c) => {
  console.error(error)
  return c.json({ error: "Internal server error" }, 500)
})

export default app
