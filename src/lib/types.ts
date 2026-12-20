export interface Person {
  id: string
  slug: string
  name: string
  regular_appearances: number
  star_appearances: number
  photo_url: string | null
  vote_count?: number
}

export interface StarBit {
  id: string
  name: string
  appearances: number
}

export interface Clip {
  id: string
  title: string
  twitch_video_id: string
  author: string
}

export interface PodiumEntry {
  person: Person
  appearances: number
}

export interface RecapStats {
  totalPeople: number
  totalRegularAppearances: number
  totalStarAppearances: number
  topRegular: PodiumEntry[]
  topStar: PodiumEntry[]
}

export const TIERS = ["S", "A", "B", "C", "D"] as const
export type Tier = (typeof TIERS)[number]
export type Assignment = Tier | "unassigned"

export interface TierlistEntry {
  person_id: string
  tier: Tier
}

export interface TierlistDetail {
  id: string
  created_at: string
  updated_at: string
  entries: Array<TierlistEntry & {
    name: string
    slug: string
    photo_url: string | null
  }>
}

export interface CommunityPerson {
  person: Person
  counts: Record<Tier, number>
  top_tier: Tier | null
  total: number
}

export const ROLE_KEYS = [
  "top",
  "jg",
  "mid",
  "adc",
  "support",
  "head_coach",
  "assistant_coach",
] as const

export type RoleKey = (typeof ROLE_KEYS)[number]

export const ROLES: Array<{
  key: RoleKey
  label: string
  optional?: boolean
}> = [
  { key: "top", label: "Toplaner" },
  { key: "jg", label: "Jungler" },
  { key: "mid", label: "Midlaner" },
  { key: "adc", label: "ADC" },
  { key: "support", label: "Support" },
  { key: "head_coach", label: "Head coach" },
  {
    key: "assistant_coach",
    label: "Assistant coach (opcional)",
    optional: true,
  },
]

export interface Team {
  id: string
  author: string
  created_at: string
  roles: Record<RoleKey, string | null>
  names: Record<RoleKey, string | null>
  votes: number
}

export interface Rankings {
  people: Person[]
  teams: Team[]
  tiers: CommunityPerson[]
}
