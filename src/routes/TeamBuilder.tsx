import {
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core"
import { useEffect, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { Avatar } from "../components/Avatar"
import { PersonPool, POOL_ID } from "../components/PersonPool"
import { RoleSlot } from "../components/RoleSlot"
import { VoteButton } from "../components/VoteButton"
import { api } from "../lib/api"
import { clearDraft, readDraft, writeDraft } from "../lib/draft"
import {
  ROLE_KEYS,
  ROLES,
  type Person,
  type RoleKey,
  type Team,
} from "../lib/types"

type Lineup = Record<RoleKey, string | null>

interface TeamDraft {
  author: string
  lineup: Lineup
}

const DRAFT_KEY = "espm-team-draft"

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

        const draft = readDraft<TeamDraft>(DRAFT_KEY)
        if (!draft) return

        setAuthor(typeof draft.author === "string" ? draft.author : "")
        const candidateIds = new Set(
          loadedPeople
            .filter((person) => person.regular_appearances > 0)
            .map((person) => person.id),
        )
        setLineup(
          Object.fromEntries(
            ROLE_KEYS.map((key) => {
              const id = draft.lineup?.[key]
              return [key, id && candidateIds.has(id) ? id : null]
            }),
          ) as Lineup,
        )
      })
      .catch((error: unknown) =>
        setStatus(`Error al cargar: ${String(error)}`),
      )

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (people.length > 0) writeDraft(DRAFT_KEY, { author, lineup })
  }, [author, lineup, people.length])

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
      clearDraft(DRAFT_KEY)
      navigate(`/equipos/${id}`)
    } catch (cause) {
      setStatus(`Error al guardar: ${String(cause)}`)
    }
  }

  // El equipo se arma solo con tertulianos regulares: quienes únicamente
  // aparecieron como estelares no entran en esta sección.
  const peopleById = new Map(people.map((person) => [person.id, person]))
  const candidates = people.filter((person) => person.regular_appearances > 0)
  const assignedIds = new Set(
    ROLE_KEYS.map((key) => lineup[key]).filter(Boolean),
  )
  const pool = candidates.filter((person) => !assignedIds.has(person.id))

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
          <div className="role-row" role="group" aria-label="Roles del equipo">
            {ROLES.map((role) => (
              <RoleSlot
                key={role.key}
                roleKey={role.key}
                label={role.label}
                optional={role.optional}
                person={peopleById.get(lineup[role.key] ?? "") ?? null}
                onRemove={() => clearRole(role.key)}
              />
            ))}
          </div>

          <PersonPool people={pool} />
        </DndContext>

        <button type="button" onClick={save} disabled={candidates.length === 0}>
          Guardar equipo
        </button>
        <p role="status">{status}</p>
      </section>

      <section aria-labelledby="equipos-populares">
        <h2 id="equipos-populares">Equipos populares</h2>
        {teams.length === 0 ? (
          <p>Todavía no hay equipos guardados.</p>
        ) : (
          <ol className="team-list">
            {teams.map((team) => (
              <li key={team.id} className="team-item">
                <div className="team-avatars" aria-hidden="true">
                  {ROLE_KEYS.map((key) => {
                    const person = peopleById.get(team.roles[key] ?? "")
                    return person ? <Avatar key={key} person={person} /> : null
                  })}
                </div>
                <Link to={`/equipos/${team.id}`}>por {team.author}</Link>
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
