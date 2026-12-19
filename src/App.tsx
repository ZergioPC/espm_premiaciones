import { NavLink, Route, Routes } from "react-router-dom"
import { Recap } from "./routes/Recap"
import { Tierlist } from "./routes/Tierlist"
import { TeamBuilder } from "./routes/TeamBuilder"
import { TeamDetail } from "./routes/TeamDetail"
import { Rankings } from "./routes/Rankings"
import { NotFound } from "./routes/NotFound"

const links = [
  { to: "/", label: "Recap", end: true },
  { to: "/tierlist", label: "Tierlist", end: false },
  { to: "/equipos", label: "Equipos", end: false },
  { to: "/ranking", label: "Ranking", end: false },
]

export default function App() {
  return (
    <>
      <header>
        <nav aria-label="Navegación principal">
          {links.map(({ to, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => (isActive ? "active" : undefined)}
            >
              {label}
            </NavLink>
          ))}
        </nav>
      </header>

      <main>
        <Routes>
          <Route path="/" element={<Recap />} />
          <Route path="/tierlist" element={<Tierlist />} />
          <Route path="/equipos" element={<TeamBuilder />} />
          <Route path="/equipos/:id" element={<TeamDetail />} />
          <Route path="/ranking" element={<Rankings />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
    </>
  )
}
