# ESPM Premiaciones

SPA de premiaciones de ESPORTMANIACOS: recap del año, tierlist colaborativa, creador de equipos y rankings de la comunidad.

## Stack

- **Frontend:** Vite + React + TypeScript + React Router v7 (SPA con `BrowserRouter`).
- **API:** Cloudflare Worker con Hono, D1 (SQLite) y cookie anónima firmada HMAC.
- **Tierlist:** drag & drop con dnd-kit y cinco niveles fijos (S/A/B/C/D).
- **Estilos:** todavía fuera de alcance; solo HTML semántico y clases estructurales.

La SPA y la API se sirven desde el **mismo Worker**: Vite proxea `/api` al Worker en development y `wrangler` sirve `dist/` en producción. Así la cookie de voto es `same-origin` (con Pages en otro dominio, `SameSite=Lax` no la enviaría en las peticiones a la API).

## Requisitos

- Node.js 20 o superior.
- Cuenta de Cloudflare para migraciones remotos y deploy (`npx wrangler login`).

## Desarrollo local

```bash
npm install
npm run db:migrate   # aplica worker/migrations/0001_init.sql a D1 local
npm run dev          # Vite en :5173 + Worker en :8787
```

Abre <http://localhost:5173>. El primer `ECONNREFUSED` del proxy es normal: Vite arranca antes que Wrangler.

Si cambias el `database_id` de `wrangler.jsonc`, Wrangler usa otro fichero D1 local: vuelve a ejecutar `npm run db:migrate`.

Comandos útiles:

| Comando | Uso |
|---|---|
| `npm run check` | Typecheck de front, config y Worker |
| `npm run build` | Check + build de la SPA en `dist/` |
| `npm test` | Tests unitarios (Vitest) de estadísticas y validadores |
| `npm run smoke` | Smoke tests contra el Worker local (lo levanta si hace falta) |
| `npm run db:migrate` | Migraciones en D1 local |
| `npm run db:migrate:remote` | Migraciones en D1 remoto |
| `npm run deploy` | Build + deploy del Worker con la SPA incluida |

## Estructura

```
src/
  routes/        Recap, Tierlist, TeamBuilder, TeamDetail, Rankings, NotFound
  components/    tarjetas, botón de voto, filas de tier y selectors de rol
  data/          personas (48) y clips de ejemplo
  lib/           tipos compartidos, wrapper de API y cálculo de stats
worker/
  src/           rutas Hono, autenticación, validación, agregados y seed
  migrations/    esquema D1
scripts/smoke.sh smoke tests de la API
```

## Datos

`src/data/people.ts` deriva de `data.txt` (no trackeado). Las apariciones regulares y estelares son campos separados: para "quién salió más veces" solo cuentan las regulares, y las estelares tienen su propio podio. Las cifras de la semilla son 48 personas, 995 apariciones regulares y 143 estelares.

Pendientes de contenido:

- Fotos: guardadas en `public/people/<slug>.webp` y enlazadas en `photo_url` como `/people/<slug>.webp`. La semilla y la migración `0004_people_photos.sql` las asignan automáticamente.
- Clips: rellenar `twitch_video_id` en `src/data/clips.ts`.

## API

| Método | Ruta | Uso |
|---|---|---|
| GET | `/api/health` | Health check |
| GET | `/api/me` | Identidad anónima (crea la cookie firmada) |
| GET | `/api/people` | Tertulianos con su número de votos |
| GET | `/api/recap` | Estadísticas del año |
| POST | `/api/people/:id/vote` | Votar a un tertuliano |
| POST | `/api/tierlists` | Guardar una tierlist completa |
| GET | `/api/tierlists/:id` | Detalle de una tierlist |
| GET | `/api/tierlists/community` | Tier más común por persona |
| POST | `/api/teams` | Crear equipo con `author` (6 roles obligatorios + asistente opcional) |
| GET | `/api/teams?sort=votes` | Alineaciones populares |
| GET | `/api/teams/:id` | Detalle compartible |
| POST | `/api/teams/:id/vote` | Votar una alineación |
| GET | `/api/rankings` | Tertulianos, equipos y tierlist agregados |

Cada identidad anónima tiene **un voto por tipo** (persona y equipo): volver a votar lo cambia, no lo duplica. Las rutas de escritura tienen rate limit por IP + votante.

## Deploy

La configuración de producción ya está en `wrangler.jsonc`: Worker `espm-premiaciones`, D1 `espm-premiaciones` (con su `database_id` real) y `FRONTEND_ORIGIN=https://espm-premiaciones.sergid26pal.workers.dev`.

1. Crear la base de datos D1 solo si no existe:

   ```bash
   npx wrangler login
   npx wrangler d1 list
   npx wrangler d1 info espm-premiaciones
   ```

2. Guardar el secreto de producción (nunca en `wrangler.jsonc` ni en GitHub):

   ```bash
   openssl rand -base64 48
   npx wrangler secret put VOTE_SECRET
   ```

3. Aplicar migraciones y desplegar la primera vez:

   ```bash
   npm run db:migrate:remote
   npm run deploy
   ```

4. GitHub Builds (Cloudflare Dashboard → Workers & Pages → el Worker → Builds):

   | Parámetro | Valor |
   |---|---|
   | Repository | `ZergioPC/espm_premiaciones` |
   | Branch | `main` |
   | Root directory | `/` |
   | Build command | `npm run build` |
   | Deploy command | `npx wrangler deploy` |

   `VOTE_SECRET` no se añade a GitHub: ya vive en los secretos del Worker.

5. Para trabajar en local, crear `.dev.vars` (ignorado por Git) con un secreto distinto:

   ```dotenv
   VOTE_SECRET=otro-valor-aleatorio
   FRONTEND_ORIGIN=http://localhost:5173
   ```

`npm run deploy` compila la SPA y despliega el Worker con `dist/` como carpeta de assets; `/api/*` se enruta al Worker y el resto de rutas caen en `index.html` para que el Router funcione con recarga directa.
