import type { D1Database } from "@cloudflare/workers-types"

export interface Env {
  DB: D1Database
  VOTE_SECRET: string
  FRONTEND_ORIGIN?: string
}

export interface PersonRow {
  id: string
  slug: string
  name: string
  photo_url: string | null
  regular_appearances: number
  star_appearances: number
  vote_count: number
}
