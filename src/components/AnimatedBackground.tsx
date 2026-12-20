import { useEffect, useRef } from "react"

/**
 * Fondos animados adaptados de src/assets/refferences/fondo.html (cápsulas)
 * y fondo2.html (malla). Los colores se leen de palette.css: cambiar la
 * paleta cambia también estos fondos, sin tocar este archivo.
 */
export type BackgroundVariant = "capsules" | "grid"

interface Palette {
  capsuleBgTop: string
  capsuleBgBottom: string
  capsuleShapes: string[]
  capsuleDash: string
  gridBgTop: string
  gridBgMid: string
  gridBgBottom: string
  gridGlow: string
  gridLine: string
  gridNode: string
  gridGlowLine: string
}

function readPalette(): Palette {
  const styles = getComputedStyle(document.documentElement)
  const read = (name: string, fallback: string) =>
    styles.getPropertyValue(name).trim() || fallback

  return {
    capsuleBgTop: read("--color-capsule-bg-top", "#031027"),
    capsuleBgBottom: read("--color-capsule-bg-bottom", "#06193a"),
    capsuleShapes: read(
      "--color-capsule-shapes",
      "#00215a, #0a2a5e, #052048, #020b1f, #031636, #0b3270",
    )
      .split(",")
      .map((color) => color.trim())
      .filter(Boolean),
    capsuleDash: read("--color-capsule-dash", "#f5b400"),
    gridBgTop: read("--color-grid-bg-top", "#020a1c"),
    gridBgMid: read("--color-grid-bg-mid", "#06204f"),
    gridBgBottom: read("--color-grid-bg-bottom", "#03112e"),
    gridGlow: read("--rgb-grid-glow", "40, 130, 255"),
    gridLine: read("--rgb-grid-line", "60, 150, 255"),
    gridNode: read("--color-grid-node", "rgba(140, 200, 255, 0.9)"),
    gridGlowLine: read("--color-grid-glow-line", "#2f8bff"),
  }
}

/* ---------- Fondo de cápsulas diagonales ---------- */

type Range = readonly [number, number]

interface CapsuleConfig {
  count: number
  width: Range
  length: Range
  speed: Range
}

const CAPSULE_ANGLE = (27 * Math.PI) / 180
const CAPSULE_SPEED = 0.5
const BIG_SHAPES: CapsuleConfig = {
  count: 36,
  width: [50, 150],
  length: [300, 750],
  speed: [1, 70],
}
const SMALL_DASHES: CapsuleConfig = {
  count: 7,
  width: [3, 4],
  length: [24, 34],
  speed: [160, 500],
}

interface Capsule {
  type: "big" | "dash"
  w: number
  len: number
  speed: number
  color: string
  x: number
  y: number
}

function rand([min, max]: Range): number {
  return min + Math.random() * (max - min)
}

function spawnCapsule(
  config: CapsuleConfig,
  color: string,
  width: number,
  height: number,
  randomY: boolean,
): Capsule {
  const len = rand(config.length)
  const drift = height * Math.tan(CAPSULE_ANGLE)

  return {
    type: "big",
    w: rand(config.width),
    len,
    speed: rand(config.speed),
    color,
    x: rand([-drift - 100, width + 100]),
    y: randomY ? rand([-len, height + len]) : -len - 50,
  }
}

function drawCapsule(ctx: CanvasRenderingContext2D, capsule: Capsule): void {
  ctx.save()
  ctx.translate(capsule.x, capsule.y)
  ctx.rotate(-CAPSULE_ANGLE)
  ctx.fillStyle = capsule.color

  const x = -capsule.w / 2
  const y = -capsule.len / 2
  const r = capsule.w / 2

  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + capsule.w, y, x + capsule.w, y + capsule.len, r)
  ctx.arcTo(x + capsule.w, y + capsule.len, x, y + capsule.len, r)
  ctx.arcTo(x, y + capsule.len, x, y, r)
  ctx.arcTo(x, y, x + capsule.w, y, r)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

function drawCapsules(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  capsules: Capsule[],
  palette: Palette,
  dt: number,
): void {
  const background = ctx.createLinearGradient(0, 0, 0, height)
  background.addColorStop(0, palette.capsuleBgTop)
  background.addColorStop(1, palette.capsuleBgBottom)
  ctx.fillStyle = background
  ctx.fillRect(0, 0, width, height)

  const dx = Math.sin(CAPSULE_ANGLE)
  const dy = Math.cos(CAPSULE_ANGLE)

  // Primero las cápsulas grandes (atrás), luego los destellos amarillos.
  for (const type of ["big", "dash"] as const) {
    const config = type === "big" ? BIG_SHAPES : SMALL_DASHES

    for (let i = 0; i < capsules.length; i++) {
      const capsule = capsules[i]
      if (capsule.type !== type) continue

      const step = capsule.speed * CAPSULE_SPEED * dt
      capsule.x += dx * step
      capsule.y += dy * step

      if (
        capsule.y - capsule.len > height + 50 ||
        capsule.x - capsule.len > width + 100
      ) {
        capsules[i] = {
          ...spawnCapsule(
            config,
            capsule.color,
            width,
            height,
            false,
          ),
          type,
        }
      }

      drawCapsule(ctx, capsules[i])
    }
  }
}

/* ---------- Fondo de malla en perspectiva ---------- */

const GRID = {
  horizon: 0.36,
  size: 2,
  length: 1.05,
  rows: 14,
  columns: 22,
  waves: 22,
  waveSpeed: 0.0004,
} as const

interface GridPoint {
  u: number
  v: number
  phase: number
  amplitude: number
}

function createGrid(): GridPoint[][] {
  const grid: GridPoint[][] = []

  for (let row = 0; row <= GRID.rows; row++) {
    const line: GridPoint[] = []

    for (let column = 0; column <= GRID.columns; column++) {
      line.push({
        u: column / GRID.columns,
        v: row / GRID.rows,
        phase: Math.random() * Math.PI * 2,
        amplitude: 0.5 + Math.random() * 0.5,
      })
    }

    grid.push(line)
  }

  return grid
}

function projectGrid(
  point: GridPoint,
  time: number,
  width: number,
  height: number,
): { x: number; y: number } {
  const horizon = height * GRID.horizon
  const depth = Math.pow(point.v, 1.8)
  const y0 = horizon + depth * (height - horizon) * GRID.length
  const wave =
    Math.sin(time * GRID.waveSpeed + point.phase) *
    GRID.waves *
    point.amplitude *
    (0.2 + point.v * 1.2)
  const spread = (0.55 + depth * 3.4) * GRID.size
  const x =
    width / 2 +
    (point.u - 0.5) * width * spread +
    Math.cos(time * GRID.waveSpeed * 0.8 + point.phase) * 8 * point.v

  return { x, y: y0 + wave }
}

function drawGrid(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  grid: GridPoint[][],
  time: number,
  palette: Palette,
): void {
  const background = ctx.createLinearGradient(0, 0, 0, height)
  background.addColorStop(0, palette.gridBgTop)
  background.addColorStop(0.4, palette.gridBgMid)
  background.addColorStop(1, palette.gridBgBottom)
  ctx.fillStyle = background
  ctx.fillRect(0, 0, width, height)

  const horizon = height * GRID.horizon
  const glow = ctx.createLinearGradient(0, horizon - 110, 0, horizon + 200)
  glow.addColorStop(0, `rgba(${palette.gridGlow}, 0)`)
  glow.addColorStop(0.4, `rgba(${palette.gridGlow}, 0.4)`)
  glow.addColorStop(1, `rgba(${palette.gridGlow}, 0)`)
  ctx.fillStyle = glow
  ctx.fillRect(0, horizon - 110, width, 310)

  const points = grid.map((line) =>
    line.map((point) => projectGrid(point, time, width, height)),
  )
  const rows = points.length - 1
  const columns = points[0].length - 1

  ctx.save()
  ctx.shadowColor = palette.gridGlowLine
  ctx.shadowBlur = 8

  for (let row = 0; row < rows; row++) {
    ctx.lineWidth = 0.8 + (row / rows) * 1.6
    ctx.strokeStyle = `rgba(${palette.gridLine}, ${0.3 + (1 - row / rows) * 0.5})`
    ctx.beginPath()

    for (let column = 0; column < columns; column++) {
      const a = points[row][column]
      const b = points[row][column + 1]
      const c = points[row + 1][column]
      const d = points[row + 1][column + 1]

      ctx.moveTo(a.x, a.y)
      ctx.lineTo(b.x, b.y)
      ctx.moveTo(a.x, a.y)
      ctx.lineTo(c.x, c.y)
      ctx.moveTo(a.x, a.y)
      ctx.lineTo(d.x, d.y)
    }

    ctx.stroke()
  }
  ctx.restore()

  ctx.fillStyle = palette.gridNode
  for (let row = 0; row < points.length; row++) {
    for (let column = 0; column < points[row].length; column++) {
      if ((column * 7 + row * 3) % 5 !== 0) continue

      ctx.beginPath()
      ctx.arc(
        points[row][column].x,
        points[row][column].y,
        1.2 + (row / points.length) * 1.6,
        0,
        Math.PI * 2,
      )
      ctx.fill()
    }
  }
}

/* ---------- Componente ---------- */

interface AnimatedBackgroundProps {
  variant: BackgroundVariant
}

export function AnimatedBackground({ variant }: AnimatedBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas: HTMLCanvasElement | null = canvasRef.current
    if (!canvas) return

    const context: CanvasRenderingContext2D | null = canvas.getContext("2d")
    if (!context) return

    // Alias no anulables: TS no conserva el narrowing dentro de las funciones
    // anidadas (resize/frame) que se pasan a la API del navegador.
    const ctx: CanvasRenderingContext2D = context

    const palette = readPalette()
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches

    let width = 0
    let height = 0
    let capsules: Capsule[] = []
    let grid: GridPoint[][] = []
    let frameId = 0
    let last = performance.now()

    function init() {
      if (variant === "capsules") {
        capsules = []

        for (let i = 0; i < BIG_SHAPES.count; i++) {
          const color =
            palette.capsuleShapes[
              Math.floor(Math.random() * palette.capsuleShapes.length)
            ] ?? palette.capsuleBgBottom
          capsules.push({
            ...spawnCapsule(BIG_SHAPES, color, width, height, true),
            type: "big",
          })
        }

        for (let i = 0; i < SMALL_DASHES.count; i++) {
          capsules.push({
            ...spawnCapsule(
              SMALL_DASHES,
              palette.capsuleDash,
              width,
              height,
              true,
            ),
            type: "dash",
          })
        }
      } else {
        grid = createGrid()
      }
    }

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = window.innerWidth
      height = window.innerHeight
      canvas!.width = Math.floor(width * dpr)
      canvas!.height = Math.floor(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      init()
    }

    function frame(now: number) {
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now

      if (variant === "capsules") {
        drawCapsules(ctx, width, height, capsules, palette, reducedMotion ? 0 : dt)
      } else {
        drawGrid(ctx, width, height, grid, reducedMotion ? 0 : now, palette)
      }

      frameId = requestAnimationFrame(frame)
    }

    window.addEventListener("resize", resize)
    resize()
    frameId = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(frameId)
      window.removeEventListener("resize", resize)
    }
  }, [variant])

  return (
    <canvas
      ref={canvasRef}
      className={`animated-bg animated-bg--${variant}`}
      aria-hidden="true"
    />
  )
}
