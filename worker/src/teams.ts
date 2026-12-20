import { ROLE_KEYS, type RoleKey, type Team } from "../../src/lib/types"
import type { Env } from "./types"

interface TeamRow {
  id: string
  author: string
  created_at: string
  votes: number
  top: string
  jg: string
  mid: string
  adc: string
  support: string
  head_coach: string
  assistant_coach: string | null
  top_name: string
  jg_name: string
  mid_name: string
  adc_name: string
  support_name: string
  head_coach_name: string
  assistant_coach_name: string | null
}

const SELECT_TEAMS = `SELECT t.id, t.author, t.created_at,
  (SELECT COUNT(*) FROM votes v WHERE v.target_type = 'team' AND v.target_id = t.id) AS votes,
  t.top, t.jg, t.mid, t.adc, t.support, t.head_coach, t.assistant_coach,
  top.name AS top_name, jg.name AS jg_name, mid.name AS mid_name,
  adc.name AS adc_name, support.name AS support_name,
  head.name AS head_coach_name, assistant.name AS assistant_coach_name
FROM teams t
JOIN people top ON top.id = t.top
JOIN people jg ON jg.id = t.jg
JOIN people mid ON mid.id = t.mid
JOIN people adc ON adc.id = t.adc
JOIN people support ON support.id = t.support
JOIN people head ON head.id = t.head_coach
LEFT JOIN people assistant ON assistant.id = t.assistant_coach`

function toTeam(row: TeamRow): Team {
  return {
    id: row.id,
    author: row.author,
    created_at: row.created_at,
    roles: Object.fromEntries(
      ROLE_KEYS.map((key) => [key, row[key]]),
    ) as Record<RoleKey, string | null>,
    names: Object.fromEntries(
      ROLE_KEYS.map((key) => [key, row[`${key}_name` as keyof TeamRow]]),
    ) as Record<RoleKey, string | null>,
    votes: row.votes,
  }
}

export async function getTeams(db: Env["DB"]): Promise<Team[]> {
  const result = await db
    .prepare(`${SELECT_TEAMS} ORDER BY votes DESC, t.created_at DESC`)
    .all<TeamRow>()

  return result.results.map(toTeam)
}

export async function getTeam(
  db: Env["DB"],
  id: string,
): Promise<Team | null> {
  const row = await db
    .prepare(`${SELECT_TEAMS} WHERE t.id = ?`)
    .bind(id)
    .first<TeamRow>()

  return row ? toTeam(row) : null
}

export async function countTeamVotes(
  db: Env["DB"],
  teamId: string,
): Promise<number> {
  const row = await db
    .prepare(
      "SELECT COUNT(*) AS count FROM votes WHERE target_type = 'team' AND target_id = ?",
    )
    .bind(teamId)
    .first<{ count: number }>()

  return row?.count ?? 0
}
