import type { Context } from "hono"
import { setCookie } from "hono/cookie"
import type { Env } from "./types"

const COOKIE_NAME = "voter_id"
const YEAR_IN_SECONDS = 60 * 60 * 24 * 365

type AppContext = Context<{ Bindings: Env }>

async function sign(value: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  )
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(value),
  )

  return Array.from(new Uint8Array(signature))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("")
}

async function isValid(
  value: string,
  signature: string,
  secret: string,
): Promise<boolean> {
  const expected = await sign(value, secret)

  if (expected.length !== signature.length) return false

  let difference = 0
  for (let index = 0; index < expected.length; index += 1) {
    difference |= expected.charCodeAt(index) ^ signature.charCodeAt(index)
  }

  return difference === 0
}

function isLocal(url: string): boolean {
  const { hostname } = new URL(url)
  return hostname === "localhost" || hostname === "127.0.0.1"
}

export async function getVoterId(c: AppContext): Promise<string> {
  const secret = c.env.VOTE_SECRET
  const rawCookie = c.req.header("cookie") ?? ""
  const match = rawCookie.match(/(?:^|;\s*)voter_id=([^;]+)/)

  if (match) {
    const [value, signature] = decodeURIComponent(match[1]).split(".")
    if (value && signature && (await isValid(value, signature, secret))) {
      return value
    }
  }

  const value = crypto.randomUUID()
  setCookie(c, COOKIE_NAME, `${value}.${await sign(value, secret)}`, {
    httpOnly: true,
    secure: !isLocal(c.req.url),
    sameSite: "Lax",
    path: "/",
    maxAge: YEAR_IN_SECONDS,
  })

  return value
}

async function hash(value: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value),
  )
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("")
}

export async function rateLimitKey(c: AppContext, voterId: string) {
  const ip = c.req.header("CF-Connecting-IP") ?? "local"
  return `${await hash(ip)}:${voterId}`
}

export async function enforceRateLimit(
  db: Env["DB"],
  key: string,
  limit = 10,
  windowMs = 60_000,
): Promise<boolean> {
  const now = Date.now()
  const previous = await db
    .prepare("SELECT window_start, count FROM rate_limits WHERE key = ?")
    .bind(key)
    .first<{ window_start: number; count: number }>()

  if (!previous || now - previous.window_start >= windowMs) {
    await db
      .prepare(
        "INSERT INTO rate_limits (key, window_start, count) VALUES (?, ?, 1) ON CONFLICT(key) DO UPDATE SET window_start = excluded.window_start, count = 1",
      )
      .bind(key, now)
      .run()
    return true
  }

  if (previous.count >= limit) return false

  await db
    .prepare("UPDATE rate_limits SET count = count + 1 WHERE key = ?")
    .bind(key)
    .run()
  return true
}
