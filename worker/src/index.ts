// Stub de la fase 1: la API real se implementa en la fase 3.
export default {
  fetch(request: Request): Response {
    const { pathname } = new URL(request.url)

    if (pathname === "/api/health") {
      return Response.json({ ok: true })
    }

    return Response.json({ error: "Not found" }, { status: 404 })
  },
}
