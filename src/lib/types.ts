export interface Person {
  id: string
  slug: string
  name: string
  regular_appearances: number
  star_appearances: number
  photo_url: string | null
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
