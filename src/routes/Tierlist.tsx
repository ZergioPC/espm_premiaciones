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
import {
  TIERS,
  type Assignment,
  type CommunityPerson,
  type Person,
  type Tier,
  type TierlistDetail,
} from "../lib/types"

const STORAGE_KEY = "espm-tierlist-id"
const LANES: Assignment[] = ["unassigned", ...TIERS]

function emptyAssignments(people: Person[]): Record<string, Assignment> {
  return Object.fromEntries(
    people.map((person) => [person.id, "unassigned" as Assignment]),
  )
}

export function Tierlist() {
  const [people, setPeople] = useState<Person[]>([])
  const [assignments, setAssignments] = useState<Record<string, Assignment>>({})
  const [view, setView] = useState<"mine" | "community">("mine")
  const [community, setCommunity] = useState<CommunityPerson[] | null>(null)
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
        setPeople(loaded)
        setAssignments(emptyAssignments(loaded))

        const savedId = localStorage.getItem(STORAGE_KEY)
        if (!savedId) return

        try {
          const detail = await api.get<TierlistDetail>(`/tierlists/${savedId}`)
          if (!active) return
          setAssignments({
            ...emptyAssignments(loaded),
            ...Object.fromEntries(
              detail.entries.map((entry) => [entry.person_id, entry.tier]),
            ),
          })
        } catch {
          localStorage.removeItem(STORAGE_KEY)
        }
      })
      .catch((error: unknown) => setStatus(`Error al cargar: ${String(error)}`))

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (view !== "community" || community) return

    api
      .get<CommunityPerson[]>("/tierlists/community")
      .then(setCommunity)
      .catch((error: unknown) =>
        setStatus(`Error al cargar la comunidad: ${String(error)}`),
      )
  }, [view, community])

  function handleDragEnd(event: DragEndEvent) {
    if (!event.over) return

    const personId = String(event.active.id)
    const lane = String(event.over.id) as Assignment
    if (!LANES.includes(lane)) return

    setAssignments((current) => ({ ...current, [personId]: lane }))
  }

  async function save() {
    setStatus("Guardando...")

    try {
      const entries = Object.entries(assignments)
        .filter(([, lane]) => lane !== "unassigned")
        .map(([person_id, lane]) => ({ person_id, tier: lane as Tier }))

      const { id } = await api.post<{ id: string }>("/tierlists", { entries })
      localStorage.setItem(STORAGE_KEY, id)
      setCommunity(null)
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

      <nav aria-label="Vistas de la tierlist">
        <button
          type="button"
          onClick={() => setView("mine")}
          aria-pressed={view === "mine"}
        >
          Mi tierlist
        </button>
        <button
          type="button"
          onClick={() => setView("community")}
          aria-pressed={view === "community"}
        >
          Comunidad
        </button>
      </nav>

      {view === "mine" ? (
        <>
          <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
            {LANES.map((lane) => (
              <TierRow key={lane} lane={lane} people={byLane[lane]} />
            ))}
          </DndContext>

          <button type="button" onClick={save} disabled={people.length === 0}>
            Guardar tierlist
          </button>

          <section aria-labelledby="selector-alternativo">
            <h2 id="selector-alternativo">Vista con selector</h2>
            <ul>
              {people.map((person) => (
                <li key={person.id}>
                  {person.name}
                  <select
                    value={assignments[person.id] ?? "unassigned"}
                    onChange={(event) =>
                      setAssignments((current) => ({
                        ...current,
                        [person.id]: event.target.value as Assignment,
                      }))
                    }
                  >
                    {LANES.map((lane) => (
                      <option key={lane} value={lane}>
                        {lane === "unassigned" ? "Sin asignar" : `Tier ${lane}`}
                      </option>
                    ))}
                  </select>
                </li>
              ))}
            </ul>
          </section>
        </>
      ) : (
        <section aria-labelledby="tierlist-comunidad">
          <h2 id="tierlist-comunidad">Tierlist de la comunidad</h2>
          {community === null ? (
            <p>Cargando...</p>
          ) : community.length === 0 ? (
            <p>Todavía no hay tierlists guardadas.</p>
          ) : (
            <ul>
              {community.map((entry) => (
                <li key={entry.person.id}>
                  {entry.person.name} — tier más común: {entry.top_tier ?? "-"} (
                  {TIERS.map((tier) => `${tier}: ${entry.counts[tier]}`).join(
                    ", ",
                  )}
                  )
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <p role="status">{status}</p>
    </>
  )
}
