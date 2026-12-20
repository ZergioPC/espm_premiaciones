/** Borradores temporales en localStorage: se descartan al guardar de verdad. */

export function readDraft<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}

export function writeDraft<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Almacenamiento lleno o deshabilitado: el borrador es solo una comodidad.
  }
}

export function clearDraft(key: string): void {
  try {
    localStorage.removeItem(key)
  } catch {
    // No hay nada que hacer si localStorage no está disponible.
  }
}
