import { useEffect, useState } from "react"
import { Avatar } from "../components/Avatar"
import { ClipCard } from "../components/ClipCard"
import { PersonCard } from "../components/PersonCard"
import { VoteButton } from "../components/VoteButton"
import { clips } from "../data/clips"
import { YEAR } from "../data/people"
import { api } from "../lib/api"
import { getRecapStats, topBy } from "../lib/stats"
import type { PodiumEntry, Person, RecapStats } from "../lib/types"

const FEATURED_VOTE_IDS = [
  "toad",
  "bukstrike",
  "mharoder",
  "jordi-lmk",
  "mfreak",
]

interface AppearanceRankingProps {
  entries: PodiumEntry[]
}

function AppearanceRanking({ entries }: AppearanceRankingProps) {
  const renderEntry = (entry: PodiumEntry, position: number) => (
    <li key={entry.person.id}>
      <span className="ranking-position">{position}.</span>
      <PersonCard person={entry.person} appearances={entry.appearances} />
      <VoteButton
        endpoint={`/people/${entry.person.id}/vote`}
        initialCount={entry.person.vote_count ?? 0}
      />
    </li>
  )

  const top3 = entries.slice(0, 3)
  const next5 = entries.slice(3, 8)
  const rest = entries.slice(8)

  return (
    <>
      {top3.length ? (
        <ol className="podium-top3">
          {top3.map((entry, index) => renderEntry(entry, index + 1))}
        </ol>
      ) : null}

      {next5.length ? (
        <ol className="podium-next5">
          {next5.map((entry, index) => renderEntry(entry, index + 4))}
        </ol>
      ) : null}

      {rest.length ? (
        <ol className="podium-rest">
          {rest.map((entry, index) => renderEntry(entry, index + 9))}
        </ol>
      ) : null}
    </>
  )
}

export function Recap() {
  const [people, setPeople] = useState<Person[]>([])
  const [stats, setStats] = useState<RecapStats | null>(null)
  const [status, setStatus] = useState("")

  useEffect(() => {
    let active = true

    api
      .get<Person[]>("/people")
      .then((loaded) => {
        if (!active) return
        setPeople(loaded)
        setStats(getRecapStats(loaded))
      })
      .catch((error: unknown) => {
        if (active) setStatus(`No se pudo cargar el recap: ${String(error)}`)
      })

    return () => {
      active = false
    }
  }, [])

  const featured = FEATURED_VOTE_IDS.map((id) =>
    people.find((person) => person.id === id),
  ).filter((person): person is Person => Boolean(person))

  const regularRanking = topBy(people, "regular_appearances", people.length)
  const starRanking = topBy(people, "star_appearances", people.length).filter(
    (entry) => entry.appearances > 0,
  )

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

          <section aria-labelledby="votacion-destacada">
            <h2 id="votacion-destacada">Vota por tus favoritos</h2>
            <div className="featured-votes">
              {featured.map((person) => (
                <article className="featured-vote" key={person.id}>
                  <Avatar person={person} />
                  <h3>{person.name}</h3>
                  <VoteButton
                    endpoint={`/people/${person.id}/vote`}
                    initialCount={person.vote_count ?? 0}
                  />
                </article>
              ))}
            </div>
          </section>

          <section aria-labelledby="mas-apariciones">
            <h2 id="mas-apariciones">Apariciones de Tertulianos</h2>
            <AppearanceRanking entries={regularRanking} />
          </section>

          <section aria-labelledby="apariciones-estelares">
            <h2 id="apariciones-estelares">
              Quién tuvo más apariciones estelares
            </h2>
            <AppearanceRanking entries={starRanking} />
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
