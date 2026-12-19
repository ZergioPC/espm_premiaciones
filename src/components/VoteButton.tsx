import { useState } from "react"
import { api } from "../lib/api"

interface VoteButtonProps {
  endpoint: string
  initialCount: number
  label?: string
}

export function VoteButton({
  endpoint,
  initialCount,
  label = "Votar",
}: VoteButtonProps) {
  const [count, setCount] = useState(initialCount)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  async function vote() {
    setBusy(true)
    setError("")

    try {
      const result = await api.post<{ count: number }>(endpoint, {})
      setCount(result.count)
    } catch (cause) {
      setError(`No se pudo votar: ${String(cause)}`)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <button type="button" onClick={vote} disabled={busy}>
        {label} ({count})
      </button>
      {error ? <span role="alert">{error}</span> : null}
    </>
  )
}
