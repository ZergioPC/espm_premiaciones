import type { Person } from "../lib/types"
import { Avatar } from "./Avatar"

interface PersonCardProps {
  person: Person
  appearances: number
}

export function PersonCard({ person, appearances }: PersonCardProps) {
  return (
    <article className="person-card">
      <Avatar person={person} />
      <h3>{person.name}</h3>
      <p>{appearances} apariciones</p>
    </article>
  )
}
