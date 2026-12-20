import { useEffect, useState } from "react"
import { Link, useParams } from "react-router-dom"
import { VoteButton } from "../components/VoteButton"
import { api } from "../lib/api"
import { ROLES, type Team } from "../lib/types"

export function TeamDetail() {
  const { id } = useParams()
  const [team, setTeam] = useState<Team | null>(null)
  const [status, setStatus] = useState("Cargando...")

  useEffect(() => {
    if (!id) return
    let active = true

    api
      .get<Team>(`/teams/${id}`)
      .then((loaded) => {
        if (!active) return
        setTeam(loaded)
        setStatus("")
      })
      .catch((error: unknown) => {
        if (active) setStatus(`No se pudo cargar el equipo: ${String(error)}`)
      })

    return () => {
      active = false
    }
  }, [id])

  return (
    <>
      <h1>Equipo de {team?.author ?? "..."}</h1>
      <p role="status">{status}</p>

      {team ? (
        <>
          <dl>
            {ROLES.map((role) => (
              <div key={role.key}>
                <dt>{role.label}</dt>
                <dd>{team.names[role.key] ?? "Sin asignar"}</dd>
              </div>
            ))}
          </dl>
          <VoteButton
            endpoint={`/teams/${team.id}/vote`}
            initialCount={team.votes}
            label="Votar equipo"
          />
        </>
      ) : null}

      <Link to="/equipos">Volver al creador de equipos</Link>
    </>
  )
}
