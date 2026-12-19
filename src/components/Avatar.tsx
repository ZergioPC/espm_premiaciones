import type { Person } from "../lib/types"

interface AvatarProps {
  person: Person
}

export function Avatar({ person }: AvatarProps) {
  const initials = person.name
    .split(" ")
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase()

  if (person.photo_url) {
    return <img className="avatar" src={person.photo_url} alt={person.name} />
  }

  return (
    <span className="avatar" aria-label={person.name} role="img">
      {initials}
    </span>
  )
}
