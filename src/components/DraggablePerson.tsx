import { useDraggable } from "@dnd-kit/core"
import { CSS } from "@dnd-kit/utilities"
import type { Person } from "../lib/types"
import { Avatar } from "./Avatar"

interface DraggablePersonProps {
  person: Person
  variant?: "chip" | "tile"
}

export function DraggablePerson({
  person,
  variant = "chip",
}: DraggablePersonProps) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({ id: person.id })

  return (
    <button
      type="button"
      ref={setNodeRef}
      className={variant === "tile" ? "tarjeta tarjeta--tile" : "tarjeta"}
      style={{
        transform: CSS.Translate.toString(transform),
        opacity: isDragging ? 0.5 : 1,
      }}
      {...listeners}
      {...attributes}
    >
      <div className="img">
        <Avatar person={person} decorative />
      </div>
      <span className="nombre">{person.name}</span>
    </button>
  )
}
