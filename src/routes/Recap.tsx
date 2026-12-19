import { ClipCard } from "../components/ClipCard"
import { PersonCard } from "../components/PersonCard"
import { clips } from "../data/clips"
import { people, YEAR } from "../data/people"
import { getRecapStats } from "../lib/stats"

const stats = getRecapStats(people)

export function Recap() {
  return (
    <>
      <h1>Recap {YEAR}</h1>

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
            </li>
          ))}
        </ol>
      </section>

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
