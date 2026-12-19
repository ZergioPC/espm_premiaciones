import type { Person, RoleKey } from "../lib/types"

interface RoleSlotProps {
  roleKey: RoleKey
  label: string
  optional?: boolean
  people: Person[]
  value: string
  onChange: (personId: string) => void
}

export function RoleSlot({
  roleKey,
  label,
  optional,
  people,
  value,
  onChange,
}: RoleSlotProps) {
  return (
    <label>
      {label}
      <select
        name={roleKey}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">Sin asignar</option>
        {people.map((person) => (
          <option key={person.id} value={person.id}>
            {person.name}
          </option>
        ))}
      </select>
      {optional ? <small> Opcional</small> : null}
    </label>
  )
}
