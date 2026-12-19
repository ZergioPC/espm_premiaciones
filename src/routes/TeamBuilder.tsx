import { useEffect, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { RoleSlot } from "../components/RoleSlot"
import { VoteButton } from "../components/VoteButton"
import { api } from "../lib/api"
import { ROLES, type Person, type RoleKey, type Team } from "../lib/types"

type Lineup = Partial<Record<RoleKey, string>>

export function TeamBuilder() {
  const [people, setPeople] = useState<Person[]>([])
  const [teams, setTeams] = useState<Team[]>([])
  const [name, setName] = useState("")
  const [lineup, setLineup] = useState<Lineup>({})
  const [status, setStatus] = useState("")
  const navigate = useNavigate()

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

  function validate(): string | null {
    if (!name.trim()) return "Ponle nombre al equipo"

    for (const role of ROLES) {
      if (!role.optional && !lineup[role.key]) {
        return `Falta ${role.label}`
      }
    }

    const ids = ROLES.map((role) => lineup[role.key]).filter(Boolean)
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
        name: name.trim(),
        top: lineup.top,
        jg: lineup.jg,
        mid: lineup.mid,
        adc: lineup.adc,
        support: lineup.support,
        head_coach: lineup.head_coach,
        assistant_coach: lineup.assistant_coach ?? null,
      })
      navigate(`/equipos/${id}`)
    } catch (cause) {
      setStatus(`Error al guardar: ${String(cause)}`)
    }
  }

  return (
    <>
      <h1>ESPM Gaming Esports</h1>
      <p>Crea tu alineación de League of Legends con tertulianos de ESPM.</p>

      <section aria-labelledby="nuevo-equipo">
        <h2 id="nuevo-equipo">Nuevo equipo</h2>

        <label>
          Nombre del equipo
          <input
            type="text"
            value={name}
            maxLength={80}
            onChange={(event) => setName(event.target.value)}
          />
        </label>

        {ROLES.map((role) => (
          <RoleSlot
            key={role.key}
            roleKey={role.key}
            label={role.label}
            optional={role.optional}
            people={people}
            value={lineup[role.key] ?? ""}
            onChange={(personId) =>
              setLineup((current) => ({ ...current, [role.key]: personId }))
            }
          />
        ))}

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
                <Link to={`/equipos/${team.id}`}>{team.name}</Link>
                <VoteButton endpoint={`/teams/${team.id}/vote`} initialCount={team.votes} />
              </li>
            ))}
          </ol>
        )}
      </section>
    </>
  )
}
