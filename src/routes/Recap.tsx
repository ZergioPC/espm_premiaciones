import { useEffect, useState } from "react"
import { ClipCard } from "../components/ClipCard"
import { PersonCard } from "../components/PersonCard"
import { VoteButton } from "../components/VoteButton"
import { clips } from "../data/clips"
import { YEAR } from "../data/people"
import { api } from "../lib/api"
import { getRecapStats } from "../lib/stats"
import type { Person, RecapStats } from "../lib/types"

export function Recap() {
  const [stats, setStats] = useState<RecapStats | null>(null)
  const [status, setStatus] = useState("")

  useEffect(() => {
    let active = true

    api
      .get<Person[]>("/people")
      .then((people) => {
        if (active) setStats(getRecapStats(people))
      })
      .catch((error: unknown) => {
        if (active) setStatus(`No se pudo cargar el recap: ${String(error)}`)
      })

    return () => {
      active = false
    }
  }, [])

  return (
    <>
      <h1>Recap {YEAR}</h1>
      {status ? <p role="alert">{status}</p> : null}
      {!stats && !status ? <p>Cargando...</p> : null}

      {stats ? (
        <>
          <section aria-labelledby="resumen">
            <h2 id="resumen">Resumen</h2>
            <dl>
              <dt>Personas que aparecieron</dt>
              <dd>{stats.totalPeople}</dd>
              <dt>Apariciones regulares</dt>
              <dd>{stats.totalRegularAppearances}</dd>
              <dt>Apariciones estelares</dt>
              <dd>{stats.totalStarAppearances}</dd>
            </dl>
          </section>

          <section aria-labelledby="mas-apariciones">
            <h2 id="mas-apariciones">
              Quiénes salieron más veces (sin contar apariciones estelares)
            </h2>
            <ol>
              {stats.topRegular.map(({ person, appearances }) => (
                <li key={person.id}>
                  <PersonCard person={person} appearances={appearances} />
                  <VoteButton
                    endpoint={`/people/${person.id}/vote`}
                    initialCount={person.vote_count ?? 0}
                  />
                </li>
              ))}
            </ol>
          </section>

          <section aria-labelledby="apariciones-estelares">
            <h2 id="apariciones-estelares">
              Quién tuvo más apariciones estelares
            </h2>
            <ol>
              {stats.topStar.map(({ person, appearances }) => (
                <li key={person.id}>
                  <PersonCard person={person} appearances={appearances} />
                  <VoteButton
                    endpoint={`/people/${person.id}/vote`}
                    initialCount={person.vote_count ?? 0}
                  />
                </li>
              ))}
            </ol>
          </section>
        </>
      ) : null}

      <section aria-labelledby="mejores-clips">
        <h2 id="mejores-clips">Mejores clips del año</h2>
        <div className="clips">
          {clips.map((clip) => (
            <ClipCard key={clip.id} clip={clip} />
          ))}
        </div>
      </section>
    </>
  )
}
