import {
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core"
import { useEffect, useMemo, useState } from "react"
import { TierRow } from "../components/TierRow"
import { api } from "../lib/api"
import { clearDraft, readDraft, writeDraft } from "../lib/draft"
import {
  TIERS,
  type Assignment,
  type Person,
  type Tier,
  type TierlistDetail,
} from "../lib/types"

const SAVED_ID_KEY = "espm-tierlist-id"
const DRAFT_KEY = "espm-tierlist-draft"
const LANES: Assignment[] = [...TIERS, "unassigned"]

function emptyAssignments(people: Person[]): Record<string, Assignment> {
  return Object.fromEntries(
    people.map((person) => [person.id, "unassigned" as Assignment]),
  )
}

function isAssignment(value: unknown): value is Assignment {
  return typeof value === "string" && LANES.includes(value as Assignment)
}

export function Tierlist() {
  const [people, setPeople] = useState<Person[]>([])
  const [assignments, setAssignments] = useState<Record<string, Assignment>>({})
  const [status, setStatus] = useState("")
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
  )

  useEffect(() => {
    let active = true

    api
      .get<Person[]>("/people")
      .then(async (loaded) => {
        if (!active) return

        const next = emptyAssignments(loaded)
        const savedId = localStorage.getItem(SAVED_ID_KEY)

        if (savedId) {
          try {
            const detail = await api.get<TierlistDetail>(`/tierlists/${savedId}`)
            if (!active) return

            for (const entry of detail.entries) {
              if (entry.person_id in next) next[entry.person_id] = entry.tier
            }
          } catch {
            localStorage.removeItem(SAVED_ID_KEY)
          }
        }

        if (!active) return

        // El borrador es más reciente que la tierlist guardada en la API.
        const draft = readDraft<Record<string, Assignment>>(DRAFT_KEY)
        if (draft) {
          for (const [id, lane] of Object.entries(draft)) {
            if (id in next && isAssignment(lane)) next[id] = lane
          }
        }

        // Se publican personas y asignaciones a la vez: si las personas se
        // pusieran antes, el efecto del borrador sobrescribiría el borrador
        // guardado con un estado todavía vacío mientras se espera la API.
        setPeople(loaded)
        setAssignments(next)
      })
      .catch((error: unknown) => setStatus(`Error al cargar: ${String(error)}`))

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (people.length > 0) writeDraft(DRAFT_KEY, assignments)
  }, [assignments, people.length])

  function handleDragEnd(event: DragEndEvent) {
    if (!event.over) return

    const personId = String(event.active.id)
    const lane = String(event.over.id)
    if (!isAssignment(lane)) return

    setAssignments((current) => ({ ...current, [personId]: lane }))
  }

  async function save() {
    setStatus("Guardando...")

    try {
      const entries = Object.entries(assignments)
        .filter(([, lane]) => lane !== "unassigned")
        .map(([person_id, lane]) => ({ person_id, tier: lane as Tier }))

      const { id } = await api.post<{ id: string }>("/tierlists", { entries })
      localStorage.setItem(SAVED_ID_KEY, id)
      clearDraft(DRAFT_KEY)
      setStatus("Tierlist guardada")
    } catch (error) {
      setStatus(`Error al guardar: ${String(error)}`)
    }
  }

  const byLane = useMemo(() => {
    const grouped = Object.fromEntries(
      LANES.map((lane) => [lane, [] as Person[]]),
    ) as Record<Assignment, Person[]>

    for (const person of people) {
      grouped[assignments[person.id] ?? "unassigned"].push(person)
    }

    return grouped
  }, [people, assignments])

  return (
    <>
      <h1>Tierlist ESPM</h1>
      <p className="tierlist-subtitle">
        Con todos los que se pasaron por el programa este año
      </p>

      <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
        {LANES.map((lane) => (
          <TierRow key={lane} lane={lane} people={byLane[lane]} />
        ))}
      </DndContext>

      <button type="button" onClick={save} disabled={people.length === 0}>
        Guardar tierlist
      </button>

      <p role="status">{status}</p>
    </>
  )
}
