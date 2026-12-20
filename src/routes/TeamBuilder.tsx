import {
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core"
import { useEffect, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { PersonPool, POOL_ID } from "../components/PersonPool"
import { RoleSlot } from "../components/RoleSlot"
import { VoteButton } from "../components/VoteButton"
import { api } from "../lib/api"
import {
  ROLE_KEYS,
  ROLES,
  type Person,
  type RoleKey,
  type Team,
} from "../lib/types"

type Lineup = Record<RoleKey, string | null>

function emptyLineup(): Lineup {
  return Object.fromEntries(
    ROLE_KEYS.map((key) => [key, null]),
  ) as Lineup
}

function isRoleKey(value: string): value is RoleKey {
  return (ROLE_KEYS as readonly string[]).includes(value)
}

export function TeamBuilder() {
  const [people, setPeople] = useState<Person[]>([])
  const [teams, setTeams] = useState<Team[]>([])
  const [author, setAuthor] = useState("")
  const [lineup, setLineup] = useState<Lineup>(emptyLineup)
  const [status, setStatus] = useState("")
  const navigate = useNavigate()
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
  )

  useEffect(() => {
    let active = true

    Promise.all([
      api.get<Person[]>("/people"),
      api.get<Team[]>("/teams?sort=votes"),
    ])
      .then(([loadedPeople, loadedTeams]) => {
        if (!active) return
        setPeople(loadedPeople)
        setTeams(loadedTeams)
      })
      .catch((error: unknown) =>
        setStatus(`Error al cargar: ${String(error)}`),
      )

    return () => {
      active = false
    }
  }, [])

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over) return

    const personId = String(active.id)
    const target = String(over.id)

    setLineup((current) => {
      const next = { ...current }

      for (const key of ROLE_KEYS) {
        if (next[key] === personId) next[key] = null
      }

      if (target === POOL_ID) return next
      if (isRoleKey(target)) next[target] = personId
      return next
    })
  }

  function clearRole(roleKey: RoleKey) {
    setLineup((current) => ({ ...current, [roleKey]: null }))
  }

  function validate(): string | null {
    if (!author.trim()) return "Pon el nombre del autor"

    for (const role of ROLES) {
      if (!role.optional && !lineup[role.key]) {
        return `Falta ${role.label}`
      }
    }

    const ids = ROLE_KEYS.map((key) => lineup[key]).filter(Boolean)
    if (new Set(ids).size !== ids.length) {
      return "Una persona no puede ocupar dos roles"
    }

    return null
  }

  async function save() {
    const error = validate()
    if (error) {
      setStatus(error)
      return
    }

    setStatus("Guardando...")
    try {
      const { id } = await api.post<{ id: string }>("/teams", {
        author: author.trim(),
        top: lineup.top,
        jg: lineup.jg,
        mid: lineup.mid,
        adc: lineup.adc,
        support: lineup.support,
        head_coach: lineup.head_coach,
        assistant_coach: lineup.assistant_coach,
      })
      navigate(`/equipos/${id}`)
    } catch (cause) {
      setStatus(`Error al guardar: ${String(cause)}`)
    }
  }

  const personById = new Map(people.map((person) => [person.id, person]))
  const assignedIds = new Set(
    ROLE_KEYS.map((key) => lineup[key]).filter(Boolean),
  )
  const pool = people.filter((person) => !assignedIds.has(person.id))

  return (
    <>
      <h1>ESPM Gaming Esports</h1>
      <p>Crea tu alineación de League of Legends con tertulianos de ESPM.</p>

      <section aria-labelledby="nuevo-equipo">
        <h2 id="nuevo-equipo">Nuevo equipo</h2>

        <label>
          Nombre del autor
          <input
            type="text"
            value={author}
            maxLength={80}
            onChange={(event) => setAuthor(event.target.value)}
          />
        </label>

        <p>Arrastra a cada tertuliano a su rol. Para quitarlo, arrástralo al grupo o usa «Quitar».</p>

        <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
          <PersonPool people={pool} />
          {ROLES.map((role) => (
            <RoleSlot
              key={role.key}
              roleKey={role.key}
              label={role.label}
              optional={role.optional}
              person={personById.get(lineup[role.key] ?? "") ?? null}
              onRemove={() => clearRole(role.key)}
            />
          ))}
        </DndContext>

        <button type="button" onClick={save} disabled={people.length === 0}>
          Guardar equipo
        </button>
        <p role="status">{status}</p>
      </section>

      <section aria-labelledby="equipos-populares">
        <h2 id="equipos-populares">Equipos populares</h2>
        {teams.length === 0 ? (
          <p>Todavía no hay equipos guardados.</p>
        ) : (
          <ol>
            {teams.map((team) => (
              <li key={team.id}>
                <Link to={`/equipos/${team.id}`}>{team.author}</Link>
                <VoteButton
                  endpoint={`/teams/${team.id}/vote`}
                  initialCount={team.votes}
                />
              </li>
            ))}
          </ol>
        )}
      </section>
    </>
  )
}
