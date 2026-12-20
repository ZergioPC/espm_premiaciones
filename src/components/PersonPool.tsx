import { useDroppable } from "@dnd-kit/core"
import type { Person } from "../lib/types"
import { DraggablePerson } from "./DraggablePerson"

interface PersonPoolProps {
  people: Person[]
}

export const POOL_ID = "pool"

export function PersonPool({ people }: PersonPoolProps) {
  const { setNodeRef, isOver } = useDroppable({ id: POOL_ID })

  return (
    <section
      ref={setNodeRef}
      className={isOver ? "person-pool person-pool--over" : "person-pool"}
      aria-label="Tertulianos sin asignar"
    >
      <h2>Tertulianos sin asignar</h2>
      <div>
        {people.length === 0 ? (
          <p>Todos los tertulianos están en el equipo.</p>
        ) : (
          people.map((person) => (
            <DraggablePerson key={person.id} person={person} />
          ))
        )}
      </div>
    </section>
  )
}
