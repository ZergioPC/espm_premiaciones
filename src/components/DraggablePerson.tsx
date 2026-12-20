import { useDraggable } from "@dnd-kit/core"
import { CSS } from "@dnd-kit/utilities"
import type { Person } from "../lib/types"
import { Avatar } from "./Avatar"

interface DraggablePersonProps {
  person: Person
}

export function DraggablePerson({ person }: DraggablePersonProps) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({ id: person.id })

  return (
    <button
      type="button"
      ref={setNodeRef}
      className="person-chip"
      style={{
        transform: CSS.Translate.toString(transform),
        opacity: isDragging ? 0.5 : 1,
      }}
      {...listeners}
      {...attributes}
    >
      <Avatar person={person} />
      {person.name}
    </button>
  )
}
