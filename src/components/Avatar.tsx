import { useEffect, useState } from "react"
import type { Person } from "../lib/types"

interface AvatarProps {
  person: Person
}

export function Avatar({ person }: AvatarProps) {
  const [failed, setFailed] = useState(false)

  // La API en producción puede tener photo_url a null; las fotos se publican
  // en /people/<slug>.webp, así que se usa esa ruta como respaldo.
  const src = person.photo_url ?? `/people/${person.slug}.webp`

  useEffect(() => {
    setFailed(false)
  }, [src])

  const initials = person.name
    .split(" ")
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase()

  if (src && !failed) {
    return (
      <img
        className="avatar"
        src={src}
        alt={person.name}
        onError={() => setFailed(true)}
      />
    )
  }

  return (
    <span className="avatar" aria-label={person.name} role="img">
      {initials}
    </span>
  )
}
