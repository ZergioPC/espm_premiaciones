import { useDroppable } from "@dnd-kit/core"
import type { Person, RoleKey } from "../lib/types"
import { DraggablePerson } from "./DraggablePerson"

interface RoleSlotProps {
  roleKey: RoleKey
  label: string
  optional?: boolean
  person: Person | null
  onRemove: () => void
}

export function RoleSlot({
  roleKey,
  label,
  optional,
  person,
  onRemove,
}: RoleSlotProps) {
  const { setNodeRef, isOver } = useDroppable({ id: roleKey })

  return (
    <section
      ref={setNodeRef}
      className={isOver ? "role-slot role-slot--over" : "role-slot"}
      aria-label={label}
    >
      <h3>
        {label} {optional ? <small>(opcional)</small> : null}
      </h3>
      {person ? (
        <>
          <DraggablePerson person={person} />
          <button type="button" onClick={onRemove}>
            Quitar
          </button>
        </>
      ) : (
        <p>Arrastra aquí a un tertuliano</p>
      )}
    </section>
  )
}
