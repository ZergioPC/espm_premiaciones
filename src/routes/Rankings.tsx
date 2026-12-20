import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { VoteButton } from "../components/VoteButton"
import { api } from "../lib/api"
import { TIERS, type Rankings as RankingsData } from "../lib/types"

type Tab = "people" | "teams" | "tiers"

const tabs: Array<{ key: Tab; label: string }> = [
  { key: "people", label: "Tertulianos" },
  { key: "teams", label: "Alineaciones" },
  { key: "tiers", label: "Tierlist" },
]

export function Rankings() {
  const [tab, setTab] = useState<Tab>("people")
  const [data, setData] = useState<RankingsData | null>(null)
  const [error, setError] = useState("")

  useEffect(() => {
    let active = true

    api
      .get<RankingsData>("/rankings")
      .then((loaded) => {
        if (active) setData(loaded)
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(`No se pudieron cargar los rankings: ${String(cause)}`)
        }
      })

    return () => {
      active = false
    }
  }, [])

  return (
    <>
      <h1>Ranking de la comunidad</h1>

      <nav aria-label="Rankings">
        {tabs.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            aria-pressed={tab === key}
          >
            {label}
          </button>
        ))}
      </nav>

      {error ? <p role="alert">{error}</p> : null}
      {!data && !error ? <p>Cargando...</p> : null}

      {data && tab === "people" ? (
        <section aria-labelledby="ranking-tertulianos">
          <h2 id="ranking-tertulianos">Tertulianos más votados</h2>
          {data.people.filter((person) => (person.vote_count ?? 0) > 0)
            .length === 0 ? (
            <p>Todavía no hay votos. ¡Vota desde el Recap!</p>
          ) : (
            <ol>
              {data.people
                .filter((person) => (person.vote_count ?? 0) > 0)
                .slice(0, 10)
                .map((person) => (
                  <li key={person.id}>
                    {person.name}
                    <VoteButton
                      endpoint={`/people/${person.id}/vote`}
                      initialCount={person.vote_count ?? 0}
                    />
                  </li>
                ))}
            </ol>
          )}
        </section>
      ) : null}

      {data && tab === "teams" ? (
        <section aria-labelledby="ranking-equipos">
          <h2 id="ranking-equipos">Alineaciones más votadas</h2>
          {data.teams.length === 0 ? (
            <p>Todavía no hay equipos creados.</p>
          ) : (
            <ol>
              {data.teams.slice(0, 10).map((team) => (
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
      ) : null}

      {data && tab === "tiers" ? (
        <section aria-labelledby="ranking-tiers">
          <h2 id="ranking-tiers">Tierlist de la comunidad</h2>
          {data.tiers.length === 0 ? (
            <p>Todavía no hay tierlists guardadas.</p>
          ) : (
            <ol>
              {data.tiers.slice(0, 10).map((entry) => (
                <li key={entry.person.id}>
                  {entry.person.name} — tier más común: {entry.top_tier ?? "-"} (
                  {TIERS.map((tier) => `${tier}: ${entry.counts[tier]}`).join(
                    ", ",
                  )}
                  )
                </li>
              ))}
            </ol>
          )}
        </section>
      ) : null}
    </>
  )
}
