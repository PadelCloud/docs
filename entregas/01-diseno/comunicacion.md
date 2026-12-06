# Comunicación entre microservicios

> Contrato técnico común (definitivo). Lo cumplen todos los servicios y el gateway. Un cambio aquí se acuerda con las parejas afectadas antes de implementarlo.

## Índice

1. [Visión general](#1-visión-general)
2. [Convenciones de la API REST](#2-convenciones-de-la-api-rest)
3. [Respuestas de éxito](#3-respuestas-de-éxito)
4. [Errores](#4-errores)
5. [Autenticación y autorización](#5-autenticación-y-autorización)
6. [Throttling](#6-throttling)
7. [Llamadas síncronas entre servicios](#7-llamadas-síncronas-entre-servicios)
8. [Eventos asíncronos](#8-eventos-asíncronos)
9. [Endpoints técnicos](#9-endpoints-técnicos)
10. [Flujos principales](#10-flujos-principales)

---

## 1. Visión general

```mermaid
flowchart LR
  FE[Frontend] -->|HTTPS + JWT| GW[API Gateway]
  GW --> JUG[Jugadores]
  GW --> CLU[Clubes/Pistas]
  GW --> RES[Reservas]
  GW --> PAR[Partidos/Torneos]
  GW --> RANK[Ranking λ]
  PAR -->|POST/DELETE reservas| RES
  PAR -->|POST /elo| RANK
  RES -.->|GET pista si falta en la MV| CLU
  GW & CLU & RES & PAR -->|plan del club| SPACE[(SPACE)]
  JUG & CLU & RES & PAR <-->|eventos| MQ{{RabbitMQ}}
```

| Mecanismo | Cuándo se usa |
|---|---|
| **REST síncrono** | El que llama necesita la respuesta para continuar (crear reservas de un partido, calcular el ELO, consultar el plan) |
| **Eventos** (RabbitMQ) | Avisar de que algo ha pasado y mantener vistas materializadas. El productor no espera a nadie |

Ningún servicio lee la base de datos de otro.

---

## 2. Convenciones de la API REST

| Aspecto | Regla |
|---|---|
| Ruta base | `/api/v1/<recurso>`; el gateway expone todo bajo el mismo dominio |
| Formato | JSON (`Content-Type: application/json; charset=utf-8`) en peticiones y respuestas |
| Nombres de campos | `camelCase`; dominio en español (`pistaId`, `precioHora`, `fechaInicio`) |
| IDs | ObjectId de Mongo como string de 24 caracteres hexadecimales. Un id mal formado → `400`; bien formado pero inexistente → `404` |
| Fechas | ISO 8601 en UTC con `Z`: `2026-12-02T18:00:00Z` |
| Dinero | Número en euros con 2 decimales: `"precio": 24.00` |
| Filtros | Query params con el nombre del campo: `GET /reservas?jugador=…&fecha=2026-12-02` |
| Paginación | `?limit=` (por defecto 20, máximo 100) y `?offset=`. La respuesta es un array y el total va en la cabecera `X-Total-Count` |
| Trazabilidad | Cabecera `X-Request-Id`. La genera el gateway si no viene, todos los servicios la registran en sus logs y la **reenvían** en sus llamadas a otros servicios |

### Semántica de los verbos

| Verbo | Uso | Éxito | Cuerpo de la respuesta |
|---|---|---|---|
| `GET` | Leer; **nunca modifica nada** | `200` | Recurso o array |
| `POST` | Crear | `201` + cabecera `Location: /api/v1/<recurso>/<id>` | Recurso creado |
| `PUT` | **Reemplazar** el recurso completo (se envían todos los campos editables) | `200` | Recurso actualizado |
| `DELETE` | Borrar de verdad: un `GET` posterior devuelve `404` | `204` | Vacío |

- Las acciones de negocio que no son borrar se modelan como cambio de estado con `PUT`. Por ejemplo, cancelar una reserva es `PUT /reservas/{id}` con `estado: "cancelada"`.
- Los campos que calcula el servidor (`_id`, `elo`, `precio`, `estado` inicial, fechas de auditoría) se ignoran si vienen en el cuerpo.

---

## 3. Respuestas de éxito

Los recursos se devuelven tal cual, sin envoltorio. El id se expone como `id`.

```http
POST /api/v1/reservas
Authorization: Bearer <jwt>
Content-Type: application/json

{ "clubId": "6751a0c2e4b0a1b2c3d4e5f6", "pistaId": "6751a0c2e4b0a1b2c3d4e5f7",
  "inicio": "2026-12-05T18:00:00Z", "fin": "2026-12-05T19:30:00Z",
  "jugadores": ["6751a0c2e4b0a1b2c3d4e600", "6751a0c2e4b0a1b2c3d4e601"] }
```

```http
HTTP/1.1 201 Created
Location: /api/v1/reservas/6751a0c2e4b0a1b2c3d4e610
X-Request-Id: 0f8b3c1e-...

{ "id": "6751a0c2e4b0a1b2c3d4e610", "clubId": "6751a0c2e4b0a1b2c3d4e5f6",
  "pistaId": "6751a0c2e4b0a1b2c3d4e5f7", "jugadorId": "6751a0c2e4b0a1b2c3d4e600",
  "jugadores": ["6751a0c2e4b0a1b2c3d4e600", "6751a0c2e4b0a1b2c3d4e601"],
  "inicio": "2026-12-05T18:00:00Z", "fin": "2026-12-05T19:30:00Z",
  "estado": "confirmada", "precio": 24.00,
  "creadoEn": "2026-12-01T10:12:00Z", "actualizadoEn": "2026-12-01T10:12:00Z" }
```

Listados:

```http
GET /api/v1/clubes?cerca=37.38,-5.98&limit=2

HTTP/1.1 200 OK
X-Total-Count: 14

[ { "id": "…", "nombre": "Club Pádel Nervión", "geo": { "lat": 37.38, "lng": -5.97 }, … },
  { "id": "…", "nombre": "Pádel Triana", … } ]
```

---

## 4. Errores

### Formato

Todos los errores, de cualquier servicio y del gateway, tienen el mismo cuerpo:

```json
{
  "error": "VALIDATION_ERROR",
  "message": "La reserva no es válida",
  "details": [
    { "field": "fin", "message": "Debe ser posterior a inicio" },
    { "field": "jugadores", "message": "Máximo 4 jugadores" }
  ],
  "requestId": "0f8b3c1e-..."
}
```

| Campo | Obligatorio | Descripción |
|---|---|---|
| `error` | Sí | Código estable en `MAYUSCULAS_CON_GUIONES`. Es lo que el frontend y otros servicios deben comprobar |
| `message` | Sí | Texto legible en español para mostrar al usuario |
| `details` | No | Lista de `{ field, message }` en errores de validación |
| `requestId` | Sí | El `X-Request-Id` de la petición |

No se devuelven trazas, mensajes internos de Mongo ni datos de otros usuarios.

### Catálogo de códigos

| HTTP | `error` | Cuándo | Ejemplo |
|---|---|---|---|
| 400 | `VALIDATION_ERROR` | Cuerpo o parámetros inválidos (Mongoose o validación de entrada) | `fin` anterior a `inicio` |
| 400 | `INVALID_ID` | Id con formato incorrecto | `GET /reservas/abc` |
| 401 | `UNAUTHORIZED` | Falta el token, firma inválida o token caducado | Sin cabecera `Authorization` |
| 401 | `INVALID_CREDENTIALS` | Login con email o contraseña incorrectos | `POST /auth/login` |
| 403 | `FORBIDDEN` | Autenticado pero sin permiso sobre el recurso | Un jugador edita el perfil de otro |
| 403 | `FEATURE_NOT_IN_PLAN` | El plan del club no incluye la funcionalidad | Crear torneo en un club Básico |
| 403 | `PLAN_LIMIT_EXCEEDED` | El club ha agotado un límite de uso | 101.ª reserva del mes en un club Básico |
| 404 | `NOT_FOUND` | El recurso no existe | `GET /partidos/{id}` borrado |
| 409 | `CONFLICT` | Conflicto genérico con el estado actual | — |
| 409 | `EMAIL_ALREADY_EXISTS` | Registro con un email ya usado | `POST /jugadores` |
| 409 | `PISTA_OCUPADA` | Solape con otra reserva confirmada | `POST /reservas` |
| 409 | `PLAN_DOWNGRADE_CONFLICT` | Bajar de plan superando sus límites | 5 pistas al pasar a Básico |
| 409 | `INVALID_STATE` | Transición de estado no permitida | Resultado en un partido `abierto` |
| 429 | `TOO_MANY_REQUESTS` | Throttling del gateway o de `/auth/login` | Ver sección 6 |
| 500 | `INTERNAL_ERROR` | Error no previsto | — |
| 503 | `SERVICE_UNAVAILABLE` | Un servicio del que depende no responde o su circuit breaker está abierto | Reservas caído al crear un partido |

Los errores por plan incluyen datos para que el frontend pueda proponer mejorar de plan:

```json
{
  "error": "PLAN_LIMIT_EXCEEDED",
  "message": "El club ha alcanzado el límite de 100 reservas este mes",
  "details": [ { "field": "reservasMes", "message": "100/100 · se renueva el 2027-01-01" } ],
  "requestId": "…"
}
```

Los `503` indican qué dependencia ha fallado:

```json
{ "error": "SERVICE_UNAVAILABLE", "message": "El servicio de reservas no está disponible, inténtalo más tarde",
  "details": [ { "field": "dependency", "message": "reservas" } ], "requestId": "…" }
```

Cada servicio implementa este formato en su propio middleware de errores (`src/middlewares/`), sin código común.

---

## 5. Autenticación y autorización

- Login con `POST /api/v1/auth/login { email, password }` → `200 { "token": "<jwt>" }`.
- Cada petición protegida lleva `Authorization: Bearer <jwt>`.
- Algoritmo **RS256**: Jugadores firma con la clave privada; gateway y servicios validan con la clave pública `JWT_PUBLIC_KEY` (variable de entorno).
- **Caducidad:** 2 horas. No hay refresh token: al caducar se vuelve a hacer login.

```json
{
  "sub": "6751a0c2e4b0a1b2c3d4e600",
  "rol": "admin_club",
  "clubId": "6751a0c2e4b0a1b2c3d4e5f6",
  "nombre": "Ana López",
  "iat": 1764583920,
  "exp": 1764591120,
  "iss": "padelcloud-jugadores"
}
```

| Claim | Descripción |
|---|---|
| `sub` | `jugadorId` |
| `rol` | `jugador` o `admin_club` |
| `clubId` | Solo si `rol` es `admin_club` |
| `iss` | Siempre `padelcloud-jugadores`; los servicios rechazan otro emisor |

- El **gateway** valida el token y rechaza con `401` antes de enrutar. **Cada servicio lo vuelve a validar**: no se fía de que la petición venga del gateway.
- Rutas públicas sin token: `POST /auth/login`, `POST /jugadores` (registro), `GET /clubes`, `GET /clubes/{id}`, `GET /clubes/{id}/pistas`, `GET /ranking`, `/health`, `/metrics`, `/api/v1/docs`.
- **Autorización** (`403 FORBIDDEN`): un jugador solo modifica sus propios datos y reservas; un `admin_club` solo gestiona su club, sus pistas, su suscripción y sus torneos.

---

## 6. Throttling

| Dónde | Clave | Límite | Responsable |
|---|---|---|---|
| Gateway, peticiones de `admin_club` | `clubId` | `peticionesMinuto` del plan del club (60 / 300 / 1.000) | P1 |
| Gateway, resto de peticiones | `sub` o IP | 120 por minuto | P1 |
| `POST /auth/login` | IP | 5 intentos por minuto | P1 |

Al superar el límite:

```http
HTTP/1.1 429 Too Many Requests
Retry-After: 30
RateLimit-Limit: 60
RateLimit-Remaining: 0
RateLimit-Reset: 30

{ "error": "TOO_MANY_REQUESTS", "message": "Demasiadas peticiones, vuelve a intentarlo en 30 s", "requestId": "…" }
```

---

## 7. Llamadas síncronas entre servicios

### Reglas comunes

| Regla | Valor |
|---|---|
| Ruta | Directa por la red interna, **sin pasar por el gateway**. URL en variables de entorno: `JUGADORES_URL`, `CLUBES_URL`, `RESERVAS_URL`, `RANKING_URL` |
| Cabeceras | Se reenvían `Authorization` (el JWT del usuario) y `X-Request-Id` |
| Timeout | 3 s por llamada (5 s para la Lambda por el arranque en frío) |
| Circuit breaker | `opossum`: se abre con un 50 % de fallos en una ventana de 10 s (mínimo 5 llamadas) y prueba de nuevo a los 30 s |
| Reintentos | Solo en operaciones idempotentes (`GET`, `PUT`, `DELETE`): 2 reintentos con espera de 200 ms y 400 ms. **Nunca** en `POST` |
| Dónde | Siempre en `src/clients/` del servicio que llama |

Cómo se traducen los errores del servicio llamado:

| Respuesta del servicio llamado | Qué responde el que llama |
|---|---|
| `2xx` | Sigue con su lógica |
| `400`, `403`, `404`, `409` con sentido para el usuario | El mismo código y el mismo `error` (por ejemplo, `409 PISTA_OCUPADA` al crear un partido) |
| `401` | `500 INTERNAL_ERROR`: indica un fallo de integración, no del usuario |
| `5xx`, timeout o circuit breaker abierto | `503 SERVICE_UNAVAILABLE` con `dependency` |

### 7.1 Partidos → Reservas · crear reserva

Al crear un partido, y por cada partido en la saga de un torneo. Petición y respuesta igual que en la [sección 3](#3-respuestas-de-éxito). Partidos guarda el `id` como `reservaId` y toma el `clubId` de la respuesta.

### 7.2 Partidos → Reservas · compensación de la saga

```http
DELETE /api/v1/reservas/{reservaId}
Authorization: Bearer <jwt del admin que crea el torneo>
X-Request-Id: …

→ 204 No Content    (o 404 si ya no existía: también se da por compensada)
```

### 7.3 Reservas → Clubes · pista que falta en la vista materializada

Solo cuando `PistaMV` no tiene la pista (arranque en vacío o evento perdido).

```http
GET /api/v1/clubes/{clubId}/pistas/{pistaId}

→ 200 { "id": "…", "clubId": "…", "nombre": "Pista 3", "tipo": "cristal",
        "exterior": true, "precioHora": 16.00, "geo": { "lat": 37.38, "lng": -5.97 } }
```

Reservas guarda el resultado en `PistaMV`. Si Clubes responde `404`, la reserva falla con `404 NOT_FOUND`.

### 7.4 Partidos → Ranking (Lambda) · calcular ELO

```http
POST {RANKING_URL}/elo
x-api-key: <RANKING_API_KEY>
X-Request-Id: …

{ "partidoId": "6751…", "clubId": "6751…",
  "parejas": [
    [ { "jugadorId": "…a", "nombre": "Ana López",  "nivel": 3.5, "elo": 1510, "ciudad": "Sevilla" },
      { "jugadorId": "…b", "nombre": "Luis Gil",   "nivel": 3.0, "elo": 1480, "ciudad": "Sevilla" } ],
    [ { "jugadorId": "…c", "nombre": "Marta Ruiz", "nivel": 3.5, "elo": 1525, "ciudad": "Sevilla" },
      { "jugadorId": "…d", "nombre": "Pablo Sanz", "nivel": 3.0, "elo": 1460, "ciudad": "Dos Hermanas" } ]
  ],
  "ganadora": 0 }

→ 200 [ { "jugadorId": "…a", "elo": 1526 }, { "jugadorId": "…b", "elo": 1496 },
        { "jugadorId": "…c", "elo": 1509 }, { "jugadorId": "…d", "elo": 1444 } ]
```

- Es idempotente por `partidoId`: si se repite, devuelve el mismo resultado sin recalcular.
- Con cada llamada la Lambda **actualiza sus datos de los cuatro jugadores** (nombre, ciudad, nivel, ELO, partidos y victorias) y sus participaciones en el club. Partidos saca `nombre`, `nivel` y `ciudad` de `JugadorMV`.

### 7.5 Ranking (Lambda) · datos y consulta

Es una ruta pública (sin token) que el gateway enruta a la Function URL de la Lambda. Hay **un único ELO por jugador**: el ranking de club no tiene un ELO aparte, filtra a los jugadores que han jugado allí.

| | Ranking general | Ranking del club |
|---|---|---|
| Ruta | `GET /api/v1/ranking?ciudad=&categoria=` | `GET /api/v1/ranking?club={clubId}` (admite también `ciudad` y `categoria`) |
| Quién lo ve | Público y gratis para todos | Público, si el club tiene `rankingClub` (Premium). Si no: `403 FEATURE_NOT_IN_PLAN`. La Lambda lo comprueba en SPACE |
| Quién aparece | Todos los jugadores con al menos un partido registrado | Jugadores con al menos un partido en ese club |
| Orden | ELO descendente | ELO descendente; se muestran los partidos y victorias **en el club** |

- **`categoria`** se calcula a partir del `nivel` del jugador. Los tramos (por ejemplo, 1.ª, 2.ª, 3.ª…) los define P4 en `docs/ranking/` y se aplican igual en torneos y ranking.
- Paginación con `?limit=` y `?offset=` y total en `X-Total-Count` (sección 2).

```http
GET /api/v1/ranking?ciudad=Sevilla&limit=2

HTTP/1.1 200 OK
X-Total-Count: 312

[ { "posicion": 1, "jugadorId": "…c", "nombre": "Marta Ruiz", "ciudad": "Sevilla", "categoria": "3a",
    "elo": 1702, "partidosJugados": 41, "victorias": 30 },
  { "posicion": 2, "jugadorId": "…a", "nombre": "Ana López", "ciudad": "Sevilla", "categoria": "3a",
    "elo": 1688, "partidosJugados": 37, "victorias": 25 } ]
```

En el ranking de club, `partidosJugados` y `victorias` son los de ese club.

**Datos propios de la Lambda** (DynamoDB o Atlas; lo decide P4):

| Tabla | Clave | Campos |
|---|---|---|
| `jugadores` | `jugadorId` | `nombre`, `ciudad`, `nivel`, `categoria`, `elo`, `partidosJugados`, `victorias`, `actualizadoEn` |
| `participaciones` | `clubId` + `jugadorId` | `partidosJugados`, `victorias` |
| `partidosProcesados` | `partidoId` | Resultado devuelto, para la idempotencia de `POST /elo` |

### 7.6 Servicios → SPACE

El formato exacto de las peticiones lo documenta P2 en `pricing/` del repo `clubes` según la API de SPACE. Todas las consultas siguen esta forma:

| Pregunta | Entrada | Respuesta que necesita el servicio |
|---|---|---|
| ¿Tiene la funcionalidad? | `clubId`, nombre de la funcionalidad ([pricing.md](pricing.md#3-nombres-en-space)) | Permitido o no |
| ¿Le queda límite? | `clubId`, nombre del límite | Valor del límite, consumo actual |
| Registrar consumo | `clubId`, nombre del límite, cantidad | Confirmación |

Si SPACE no responde, la operación se rechaza con `503 SERVICE_UNAVAILABLE` (`dependency: space`).

---

## 8. Eventos asíncronos

### Infraestructura (P3)

| Elemento | Valor |
|---|---|
| Exchange | `padelcloud.events`, tipo `topic`, durable |
| Routing key | El `type` del evento, por ejemplo `reserva.cancelada` |
| Colas | Una por servicio consumidor, durable: `jugadores.events`, `reservas.events`, `partidos.events` |
| Dead-letter | Exchange `padelcloud.dlx` y cola `padelcloud.dlq` |
| Mensajes | Persistentes, `content_type: application/json`, `message_id` igual al `id` del evento |
| Conexión | `RABBITMQ_URL` en variables de entorno |

| Cola | Routing keys enlazadas |
|---|---|
| `jugadores.events` | `club.creado`, `club.eliminado`, `reserva.cancelada`, `elo.actualizado` |
| `reservas.events` | `pista.*` |
| `partidos.events` | `jugador.*`, `reserva.cancelada` (opcional: `reserva.creada`) |

### Sobre común

```json
{
  "id": "b3c1f5e2-8a4d-4c3e-9f11-2a7d6e0c9b10",
  "type": "reserva.cancelada",
  "version": 1,
  "occurredAt": "2026-12-05T07:00:00Z",
  "source": "reservas",
  "data": { }
}
```

| Campo | Descripción |
|---|---|
| `id` | UUID v4 único del evento; clave de idempotencia |
| `type` | `<entidad>.<acción en participio>` |
| `version` | Versión del formato de `data`. Sube si hay un cambio incompatible |
| `occurredAt` | Cuándo ocurrió, en UTC |
| `source` | `jugadores`, `clubes`, `reservas` o `partidos` |
| `data` | Contenido específico del evento |

### Catálogo

**`jugador.creado` · `jugador.actualizado`** — Jugadores → Partidos

```json
{ "jugadorId": "6751…600", "nombre": "Ana López", "nivel": 3.5, "elo": 1510, "ciudad": "Sevilla" }
```

**`jugador.eliminado`** — Jugadores → Partidos

```json
{ "jugadorId": "6751…600" }
```

**`club.creado`** — Clubes → Jugadores

```json
{ "clubId": "6751…5f6", "adminId": "6751…600", "nombre": "Club Pádel Nervión" }
```

**`club.eliminado`** — Clubes → Jugadores. Se publica **después** de `pista.eliminada` de cada pista del club.

```json
{ "clubId": "6751…5f6", "adminId": "6751…600" }
```

**`pista.creada` · `pista.actualizada`** — Clubes → Reservas

```json
{ "pistaId": "6751…5f7", "clubId": "6751…5f6", "nombre": "Pista 3", "tipo": "cristal",
  "exterior": true, "precioHora": 16.00, "geo": { "lat": 37.38, "lng": -5.97 } }
```

**`pista.eliminada`** — Clubes → Reservas (cancela las reservas futuras con `motivo: pista_eliminada`)

```json
{ "pistaId": "6751…5f7", "clubId": "6751…5f6" }
```

**`reserva.creada`** — Reservas → (opcional) Partidos

```json
{ "reservaId": "6751…610", "pistaId": "6751…5f7", "clubId": "6751…5f6",
  "jugadores": ["6751…600", "6751…601"], "inicio": "2026-12-05T18:00:00Z", "fin": "2026-12-05T19:30:00Z" }
```

**`reserva.cancelada`** — Reservas → Partidos (partido `aplazado`) y Jugadores (email)

```json
{ "reservaId": "6751…610", "pistaId": "6751…5f7", "clubId": "6751…5f6",
  "jugadores": ["6751…600", "6751…601"], "inicio": "2026-12-05T18:00:00Z", "motivo": "lluvia" }
```

| `motivo` | Origen | ¿Email a los jugadores? |
|---|---|---|
| `lluvia` | Job de lluvia | Sí |
| `usuario` | `PUT` con `estado: cancelada` | Sí, a los demás jugadores |
| `eliminada` | `DELETE` (por ejemplo, la saga) | No |
| `pista_eliminada` | Consumo de `pista.eliminada` | Sí |

**`partido.jugado`** — Partidos → (registro)

```json
{ "partidoId": "6751…700", "clubId": "6751…5f6", "jugadores": ["…a", "…b", "…c", "…d"],
  "resultado": [ { "pareja1": 6, "pareja2": 4 }, { "pareja1": 7, "pareja2": 5 } ] }
```

**`elo.actualizado`** — Partidos → Jugadores

```json
{ "partidoId": "6751…700", "elos": [ { "jugadorId": "…a", "elo": 1526 }, { "jugadorId": "…b", "elo": 1496 } ] }
```

### Garantías y reglas

| Regla | Detalle |
|---|---|
| Entrega | **Al menos una vez**: un evento puede llegar repetido |
| Idempotencia | El consumidor guarda los `id` procesados (colección `processed_events` con TTL de 7 días). Si el `id` ya está, hace `ack` sin procesar |
| Orden | **No garantizado**. Las vistas materializadas guardan el `occurredAt` del último evento aplicado e ignoran los anteriores |
| Confirmación | `ack` solo después de procesar y guardar |
| Errores | `nack` con hasta 3 reintentos (cabecera `x-retries`). Después, a `padelcloud.dlq` y log con el `id` |
| Publicación | Después de guardar en la base de datos. Si el broker no responde, se reintenta 3 veces y se registra en el log; la operación del usuario no se deshace |
| Versiones | Un consumidor ignora (con `ack` y log) los eventos con una `version` que no conoce |

---

## 9. Endpoints técnicos

Todos los servicios y el gateway exponen:

| Endpoint | Respuesta |
|---|---|
| `GET /health` | `200 { "status": "ok", "service": "reservas", "version": "1.2.0", "checks": { "mongo": "ok", "rabbitmq": "ok" } }` · `503` con `status: "degraded"` si falla alguna dependencia |
| `GET /metrics` | Formato Prometheus (`prom-client`): métricas por defecto + `http_requests_total` y `http_request_duration_seconds` con etiquetas `method`, `route`, `status` + las de negocio de cada servicio |
| `GET /api/v1/docs` | Swagger UI generado desde `openapi.yaml` |

---

## 10. Flujos principales

### Crear reserva

```mermaid
sequenceDiagram
  participant FE as Frontend
  participant GW as Gateway
  participant RES as Reservas
  participant CLU as Clubes
  participant SP as SPACE
  participant MQ as RabbitMQ
  FE->>GW: POST /api/v1/reservas (JWT)
  GW->>GW: valida JWT y throttling
  GW->>RES: POST /api/v1/reservas
  RES->>RES: busca la pista en PistaMV
  opt la pista no está en la MV
    RES->>CLU: GET /clubes/{clubId}/pistas/{pistaId}
  end
  RES->>SP: reservasOnline · reservasMes · antelacionDias del club
  alt sin plan o sin límite
    RES-->>FE: 403 FEATURE_NOT_IN_PLAN / PLAN_LIMIT_EXCEEDED
  else solape
    RES-->>FE: 409 PISTA_OCUPADA
  else correcto
    RES->>RES: guarda la reserva confirmada
    RES->>SP: registra el consumo de reservasMes
    RES->>MQ: reserva.creada
    RES-->>FE: 201 + Location
  end
```

### Cancelación por lluvia

```mermaid
sequenceDiagram
  participant CRON as Job (cada hora)
  participant RES as Reservas
  participant SP as SPACE
  participant OW as OpenWeather
  participant MQ as RabbitMQ
  participant JUG as Jugadores
  participant PTD as Partidos
  CRON->>RES: reservas confirmadas en pistas exteriores, próximas 24 h
  RES->>SP: ¿cancelacionLluvia en el plan del club?
  RES->>OW: previsión por ubicación (rate limit, caché, circuit breaker)
  alt OpenWeather no responde
    RES->>RES: no cancela nada
  else probabilidad ≥ 70 %
    RES->>RES: estado = cancelada_lluvia
    RES->>MQ: reserva.cancelada { motivo: lluvia }
    MQ->>JUG: email a los jugadores (SendGrid)
    MQ->>PTD: partido aplazado
  end
```

### Crear torneo (saga)

```mermaid
sequenceDiagram
  participant FE as Frontend
  participant PTD as Partidos
  participant SP as SPACE
  participant RES as Reservas
  FE->>PTD: POST /api/v1/torneos (admin_club)
  PTD->>SP: torneos · torneosMes del club
  PTD->>PTD: guarda el torneo pendiente
  loop por cada partido del torneo
    PTD->>RES: POST /api/v1/reservas
  end
  alt todas las reservas correctas
    PTD->>PTD: torneo confirmado
    PTD->>SP: registra el consumo de torneosMes
  else falla alguna
    loop por cada reserva ya creada
      PTD->>RES: DELETE /api/v1/reservas/{id}
    end
    PTD->>PTD: torneo rechazado
  end
  PTD-->>FE: 201 + Location (con el estado final)
```

### Registrar resultado

```mermaid
sequenceDiagram
  participant FE as Frontend
  participant PTD as Partidos
  participant RK as Ranking (Lambda)
  participant MQ as RabbitMQ
  participant JUG as Jugadores
  FE->>PTD: PUT /api/v1/partidos/{id} con resultado
  PTD->>PTD: estado = jugado
  PTD->>RK: POST /elo
  alt Lambda no responde
    PTD->>PTD: ELO pendiente, un job reintenta
  else correcto
    PTD->>PTD: actualiza JugadorMV
    PTD->>MQ: partido.jugado + elo.actualizado
    MQ->>JUG: actualiza el ELO del perfil
  end
  PTD-->>FE: 200
```

### Alta de club

```mermaid
sequenceDiagram
  participant FE as Frontend
  participant CLU as Clubes
  participant GM as Google Maps
  participant SP as SPACE
  participant MQ as RabbitMQ
  participant JUG as Jugadores
  FE->>CLU: POST /api/v1/clubes (admin_club)
  CLU->>GM: geocoding de la dirección (caché, rate limit)
  CLU->>CLU: guarda el club
  CLU->>SP: crea el contrato en plan Básico
  CLU->>MQ: club.creado
  MQ->>JUG: asigna clubId al administrador
  CLU-->>FE: 201 + Location
  Note over FE,JUG: el clubId aparece en el JWT a partir del siguiente login
```
