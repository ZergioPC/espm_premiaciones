# Plan: ESPM Premiaciones (ESPORTMANIACOS)

## Decisiones tomadas

- **Frontend:** Vite + React + TypeScript + React Router v7 en modo SPA (`BrowserRouter`).
- **Backend:** Cloudflare Worker con Hono + D1 (SQLite) + cookie anónima firmada para votos.
- **Tierlist:** drag & drop con dnd-kit, 5 niveles fijos S/A/B/C/D.
- **Estilos:** CSS global sin Tailwind ni librerías de UI. Los colores están centralizados en `src/styles/palette.css` (única fuente de la paleta, también la leen los canvas). Display tipo Impact (`Anton` con fallback a `Impact`) y cuerpo neogrotesco (`Barlow`). Los fondos animados de `src/assets/refferences/` se usan vía `AnimatedBackground`: cápsulas en Recap/Ranking/404 y malla en Tierlist/Equipos.
- **Fotos:** campo `photo_url` en los datos con fallback a avatar de iniciales; los archivos se añadirán después en `public/people/`.
- **Clips:** datos de ejemplo con `twitch_video_id`; se rellenan luego.

## Estado actual

Repo con `LICENSE`, `data.txt` (sin trackear) y un commit inicial. No hay código ni package.json: se crea todo desde cero.

## Estructura de archivos

```
package.json                 # scripts: dev, dev:web, dev:api, build, test, check, db:migrate
tsconfig.json, tsconfig.node.json
vite.config.ts               # proxy /api -> http://localhost:8787
index.html
wrangler.jsonc               # binding D1 + compat date

src/
  main.tsx                   # createBrowserRouter / BrowserRouter
  App.tsx                    # layout + <Outlet /> + NavLink
  routes/
    Recap.tsx
    Tierlist.tsx
    TeamBuilder.tsx
    Rankings.tsx
    NotFound.tsx
  components/
    PersonCard.tsx
    Avatar.tsx
    VoteButton.tsx
    TierRow.tsx
    RoleSlot.tsx
    ClipCard.tsx
  data/
    people.ts                # semilla derivada de data.txt
    clips.ts                 # clips de ejemplo (Twitch)
  lib/
    api.ts                   # fetch wrapper tipado
    stats.ts                 # cálculos de appariciones / ranking
    types.ts                 # tipos compartidos front/worker

worker/
  src/
    index.ts                 # app Hono, rutas /api/*
    validation.ts            # esquemas Zod
    auth.ts                  # cookie UUID firmada HMAC + rate limit
  migrations/
    0001_init.sql
```

## Datos semilla (`data.txt`)

Normalizar a `Person { id, slug, name, regular_appearances, star_appearances, photo_url }`.
Las apariciones estelares se guardan en campo separado y **no** cuentan para "quién salió más veces".

Punto a confirmar al implementar: los totales de `data.txt` (ej. Toad 201) ¿ya excluyen las apariciones estelares o hay que restarlas? Centralizar la respuesta en `src/lib/stats.ts`.

También se pueden extraer como secciones opcionales del Recap: golpes de estado, skins desbloqueadas, promesas cumplidas/pendientes y apuestas.

## Esquema D1 (`0001_init.sql`)

- `people`: `id TEXT PK`, `slug UNIQUE`, `name`, `photo_url`, `regular_appearances`, `star_appearances`.
- `tierlists`: `id TEXT PK`, `voter_id`, `created_at`, `updated_at`.
- `tierlist_entries`: `tierlist_id`, `person_id`, `tier TEXT CHECK (tier IN ('S','A','B','C','D'))`, `PK (tierlist_id, person_id)`.
- `teams`: `id TEXT PK`, `voter_id`, `name`, `top`, `jg`, `mid`, `adc`, `support`, `head_coach`, `assistant_coach NULL`, `created_at`. Columnas de roles son `person_id` con FK a `people`.
- `votes`: `id TEXT PK`, `voter_id`, `target_type CHECK IN ('person','team')`, `target_id`, `created_at`, `UNIQUE (voter_id, target_type, target_id)` → permite cambiar voto sin duplicar.
- `rate_limits`: `key TEXT PK` (hash(IP) + voter_id), `window_start`, `count`.

Rankings con `COUNT`/`GROUP BY` (o vistas SQL), sin contadores denormalizados.

## API del Worker

| Método | Ruta | Uso |
|---|---|---|
| GET | `/api/people` | listado de tertulianos |
| GET | `/api/recap` | estadísticas del año |
| POST | `/api/people/:id/vote` | voto directo a tertuliano |
| POST | `/api/tierlists` | guardar tierlist completa (cada persona una sola vez, tiers válidos) |
| GET | `/api/tierlists/:id` | detalle de una tierlist |
| GET | `/api/tierlists/community` | agregado: tier más común por persona |
| POST | `/api/teams` | crear equipo (roles únicos, 6 obligatorios + asistente opcional) |
| GET | `/api/teams?sort=votes` | alineaciones populares |
| GET | `/api/teams/:id` | detalle compartible |
| POST | `/api/teams/:id/vote` | votar equipo |
| GET | `/api/rankings` | resumen de tertulianos + equipos |

Identidad: cookie `HttpOnly; Secure; SameSite=Lax` con UUID firmado HMAC (secreto en Worker). Rate limit por hash(IP) + voter_id en las rutas de escritura. CORS restringido al origen del front. Validación de bodies con Zod compartido desde `src/lib/`.

## Rutas / páginas

1. `/` **Recap**: stats del año (más apariciones regulares, más estelares), podio simple, grid de clips de Twitch y botones de voto por tertuliano.
2. `/tierlist`: 5 carriles S/A/B/C/D con dnd-kit + pool de "sin asignar"; guardar en D1; toggle "Mi tierlist / Comunidad". Fallback móvil con selector por persona (sin estilos complejos).
3. `/equipos`: 7 slots (top, jg, mid, adc, support, head coach, assistant coach opcional), selector de personas, validación, nombre, guardado y enlace `/equipos/:id` con voto.
4. `/ranking`: pestañas de tertulianos más votados, alineaciones más populares y tierlist de la comunidad.
5. `*` **NotFound**.

"Tertulianos más votados" = votos directos desde Recap/Tierlist. Alternativa si se decide luego: contar veces que cada persona fue puesta en S.

## Fases de implementación

1. Scaffolding: package.json, TS, Vite, proxy `/api`, Router con layout y rutas vacías. Verificar `npm run dev` y `npm run check`.
2. Semilla de personas y clips + Recap con stats calculadas en `stats.ts`.
3. Worker + Hono + D1 + migración + rutas de lectura + cookie firmada. Verificar `wrangler dev` y `npm run db:migrate --local`.
4. Tierlist con dnd-kit y POST a `/api/tierlists`; vista comunidad.
5. Creador de equipos, validación de roles, detalle compartible y voto.
6. Rankings agregados y estados de carga/vacío/error en las peticiones.
7. Tests (Vitest) de `stats.ts` y validadores; smoke tests con `curl` contra el Worker local.
8. README: `npm run dev`, migración local/remota y deploy (Pages para el static + Worker para la API).

## Pendientes / a confirmar

- Si los totales de `data.txt` incluyen o no las apariciones estelares.
- Definición final de "tertulianos más votados" (voto directo vs. tier S).
- IDs de vídeos de Twitch para los clips.
- Ubicación final de las fotos (local `public/people/` o R2 más adelante).
- Diseño visual y branding ESPM: se trabaja después de cerrar la estructura funcional.
