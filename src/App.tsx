import { NavLink, Route, Routes, useLocation } from "react-router-dom"
import { AnimatedBackground, type BackgroundVariant } from "./components/AnimatedBackground"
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

// Cápsulas (fondo.html) para Recap/Ranking/404; malla (fondo2.html) para
// Tierlist y Equipos, que tienen un aire más de competición.
function backgroundFor(pathname: string): BackgroundVariant {
  return pathname === "/tierlist" || pathname.startsWith("/equipos")
    ? "grid"
    : "capsules"
}

export default function App() {
  const { pathname } = useLocation()

  return (
    <div className="app-shell">
      <AnimatedBackground variant={backgroundFor(pathname)} />

      <header className="site-header">
        <nav className="site-nav" aria-label="Navegación principal">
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

      <main className="site-main">
        <Routes>
          <Route path="/" element={<Recap />} />
          <Route path="/tierlist" element={<Tierlist />} />
          <Route path="/equipos" element={<TeamBuilder />} />
          <Route path="/equipos/:id" element={<TeamDetail />} />
          <Route path="/ranking" element={<Rankings />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
    </div>
  )
}
