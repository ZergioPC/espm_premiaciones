import { useDroppable } from "@dnd-kit/core"
import type { Assignment, Person } from "../lib/types"
import { DraggablePerson } from "./DraggablePerson"

interface TierRowProps {
  lane: Assignment
  people: Person[]
}

export function TierRow({ lane, people }: TierRowProps) {
  const { setNodeRef, isOver } = useDroppable({ id: lane })

  return (
    <section
      ref={setNodeRef}
      className={isOver ? "tier-row tier-row--over" : "tier-row"}
      aria-label={lane === "unassigned" ? "Sin asignar" : `Tier ${lane}`}
    >
      <h2>{lane === "unassigned" ? "Sin asignar" : `Tier ${lane}`}</h2>
      <div>
        {people.map((person) => (
          <DraggablePerson key={person.id} person={person} variant="tile" />
        ))}
      </div>
    </section>
  )
}
