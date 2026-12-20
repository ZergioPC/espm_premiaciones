import { useDroppable } from "@dnd-kit/core"
import type { Assignment, Person } from "../lib/types"
import { DraggablePerson } from "./DraggablePerson"

interface TierRowProps {
  lane: Assignment
  people: Person[]
}

export function TierRow({ lane, people }: TierRowProps) {
  const { setNodeRef, isOver } = useDroppable({ id: lane })
  const isPool = lane === "unassigned"
  const className = [
    "tier-row",
    isPool ? "tier-row--pool" : "",
    isOver ? "tier-row--over" : "",
  ]
    .filter(Boolean)
    .join(" ")

  return (
    <section
      ref={setNodeRef}
      className={className}
      aria-label={isPool ? "Sin asignar" : `Tier ${lane}`}
    >
      {isPool ? null : <h2>Tier {lane}</h2>}
      <div>
        {people.map((person) => (
          <DraggablePerson key={person.id} person={person} variant="tile" />
        ))}
      </div>
    </section>
  )
}
