import { Link } from "react-router-dom"

export function NotFound() {
  return (
    <>
      <h1>Página no encontrada</h1>
      <Link to="/">Volver al Recap</Link>
    </>
  )
}
