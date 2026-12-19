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
