# PadelCloud · Proyecto FIS (Máster M179, US · curso 2026/27)

> Documento de contexto del proyecto. Claude Code lo lee al abrir el repositorio: describe qué se construye, cómo se reparte y qué reglas hay que cumplir. Si algo de aquí choca con el enunciado oficial (`Proyecto-2027.pdf`), manda el enunciado.

> ⚠️ **Esto es una primera propuesta de proyecto, no el diseño cerrado.** Cada pareja decide la definición concreta de su microservicio y la documenta en `docs/<servicio>/` (propuesta, decisiones tomadas y desarrollo final). **Para un servicio concreto, lo que diga su carpeta `docs/<servicio>/` prevalece sobre este documento.** Lo que afecte a otras parejas (contratos de API y eventos de las secciones 5 y 6, pricing, estructura común) se acuerda entre todos y se actualiza aquí.

---

## 1. Qué es

**PadelCloud** es una aplicación cloud-native basada en microservicios para reservar pistas de pádel, organizar partidos por nivel y gestionar torneos.

**Funcionalidad diferencial:** si va a llover en una pista exterior, la reserva se cancela automáticamente, se libera la pista y se avisa por email a los jugadores (en clubes con plan Pro o Premium).

**Modelo de negocio:** los jugadores usan la app gratis; **los clubes pagan una suscripción** por estar en ella (sección 7).

- Equipo: 8 personas, 4 parejas. Cada pareja es dueña de **un microservicio** (más una pieza de infraestructura común).
- **No puede haber código de un microservicio hecho por personas de otra pareja.**
- Objetivo de nota: **nivel 9 asegurado, nivel 10 con margen**.
- Entrega final: **13 de enero de 2027**.

---

## 2. Reparto

| Pareja | Microservicio | Recurso principal | Externo | Infraestructura común |
|---|---|---|---|---|
| P1 | **Jugadores** | `/api/v1/jugadores` + `/api/v1/auth` | SendGrid | API Gateway + CI/CD (workflows comunes, compose global y despliegue) |
| P2 | **Clubes/Pistas** | `/api/v1/clubes` (+ pistas anidadas) | AWS S3 + Google Maps Geocoding | Plataforma de pricing: especificación en Sphere, SPACE operativo, contratos de los clubes, documentación y mock (sección 7) |
| P3 | **Reservas** | `/api/v1/reservas` | OpenWeather | Broker de mensajes (RabbitMQ) |
| P4 | **Partidos/Torneos** + **Ranking** (serverless) | `/api/v1/partidos`, `/api/v1/torneos`, `/api/v1/ranking` | AWS Lambda | Prometheus/Grafana |

Integrantes de cada pareja: _por completar_.

**Trabajo común**:

| Tarea | Quién |
|---|---|
| Parte común del frontend (router, layout, login, cliente HTTP con el token) | Entre todos |
| Guía de estilo del frontend (colores, tipografía, componentes base) en `docs/frontend/` | Se define entre todos y **todas las pantallas la siguen** para que la app tenga un aspecto uniforme |
| Pantallas de cada servicio (`frontend/src/features/<servicio>/`) | La pareja dueña del servicio |
| Ficha técnica de la API externa (nivel 5) y análisis de la suscripción óptima (nivel 9) | Cada pareja la de su API, en `docs/<servicio>/APIS-EXTERNAS.md` |
| Vídeo de demostración y presentación de 30 min | Entre todos |

---

## 3. Stack y decisiones técnicas

| Ámbito | Decisión | Motivo |
|---|---|---|
| Backend | **Node.js LTS + Express** (JavaScript) | El enunciado exige tests de componente en JavaScript con Jest |
| Persistencia | **MongoDB** (Atlas en la nube, contenedor en local) + **Mongoose** | NoSQL obligatorio y validación antes de guardar |
| Auth | **JWT RS256**: lo emite Jugadores y **cada servicio lo valida** con la clave pública. Claims: `sub` (jugadorId), `rol` y, si es `admin_club`, `clubId` | Para que la característica JWT cuente a todas las parejas |
| Frontend | **React + Vite + React Router**, un único frontend común | Cada pareja programa su parte con rutas propias |
| Gateway | Servicio Node propio (`http-proxy-middleware` + validación JWT + throttling por plan) | Es código evaluable de P1 |
| Mensajería | **RabbitMQ** con exchange `topic` | ✅ Validado con el profesor (nota 1 del enunciado) |
| Pricing | **SPACE** + especificación en **Sphere**; el cliente con contrato es el **club** | Obligatorio para la aplicación básica |
| Serverless | **AWS Lambda** (Function URL) para Ranking | Microservicio adicional de P4 |
| Contenedores | Docker, un `Dockerfile` por servicio y `docker-compose` para el entorno completo | Obligatorio |
| Repositorio | **Monorepo** único con una carpeta por pieza; ramas `main` + `dev` (sección 11) | Integración continua real entre servicios y propiedad por carpetas con CODEOWNERS |
| CI/CD | **GitHub Actions**: tests + imagen Docker por servicio (filtrado por carpeta), despliegue automático desde `main` | Obligatorio (CI) y avanzada de aplicación (CD) |
| Observabilidad | `prom-client` en cada servicio → Prometheus → Grafana | Característica avanzada de microservicio |
| Despliegue | _Por decidir_: VM con docker compose (AWS EC2 / Azure) o PaaS | Debe ser accesible desde la nube |

Librerías de referencia: `express`, `mongoose`, `jsonwebtoken`, `jest`, `supertest`, `mongodb-memory-server`, `opossum` (circuit breaker), `bottleneck` (rate limit hacia APIs externas), `express-rate-limit`, `ioredis` (caché), `amqplib`, `prom-client`, `swagger-ui-express`, `@sendgrid/mail`, `@aws-sdk/client-s3`, `axios`, `node-cron`.

Documentación de SPACE: https://sphere-docs.vercel.app/docs/2.0.1/api/space/introduction · Sphere: https://sphere.score.us.es

---

## 4. Arquitectura

```
                 Jugador / admin de club
                           │
                 ┌─────────▼─────────┐        ┌──────────────┐
                 │  Frontend común   │◄ ─ ─ ─ │    SPACE     │
                 │ React (rutas/par) │toggles │ planes, add- │
                 └─────────┬─────────┘        │ ons, límites │
                           │ HTTPS + JWT      └──────┬───────┘
 ┌─────────────────────────▼─────────────────────────┴───────────┐
 │        API Gateway · /api/v1/* · JWT · throttling por plan    │
 └──────┬──────────────┬──────────────┬──────────────┬───────────┘
        │              │ GET pista(CB)│POST reserva  │
 ┌──────▼─────┐ ┌──────▼─────┐ ┌──────▼─────┐ ┌──────▼──────────┐
 │ Jugadores  │ │Clubes/Pist.│◄┤  Reservas  │◄┤Partidos/Torneos │──► Ranking (Lambda)
 │ (P1)       │ │ (P2)       │ │ (P3)       │ │ (P4)            │
 └─┬──────┬───┘ └─┬──────┬───┘ └─┬──────┬───┘ └─┬───────────────┘
   │      │       │      │       │      │       │
 Mongo SendGrid Mongo S3+Maps  Mongo OpenWeather Mongo
   │              │              │              │
 ══╧══════════════╧══════════════╧══════════════╧═══════════════
          Broker de mensajes (RabbitMQ) · eventos de dominio
```

Reglas de arquitectura:

1. **Cada servicio tiene su propia base de datos.** Nadie lee la base de datos de otro servicio.
2. **Toda la integración se hace por backend**: llamadas REST entre servicios (con circuit breaker) o eventos.
3. El frontend **solo** habla con el API Gateway.
4. Los datos de otros servicios que se necesitan a menudo se guardan como **vista materializada** alimentada por eventos (`PistaMV` en Reservas, `JugadorMV` en Partidos).
5. Las llamadas a APIs externas pasan siempre por un cliente con **rate limit** y, si procede, **circuit breaker** y **caché**.

---

## 5. Microservicios

Códigos de estado comunes: `400` validación · `401` sin token o token inválido · `403` sin permiso o fuera del plan del club · `404` no existe · `409` conflicto.

### P1 · Jugadores

Perfiles de jugador, nivel/ELO y emisión del JWT.

| Método | Ruta | Respuestas |
|---|---|---|
| POST | `/api/v1/auth/login` | 200 `{ token }` · 400 · 401 |
| POST | `/api/v1/jugadores` | 201 · 400 · 409 email repetido |
| GET | `/api/v1/jugadores?nivel=&ciudad=` | 200 |
| GET | `/api/v1/jugadores/{id}` | 200 · 404 |
| PUT | `/api/v1/jugadores/{id}` | 200 · 400 · 403 · 404 |
| DELETE | `/api/v1/jugadores/{id}` | 204 · 403 · 404 |

**Modelo `Jugador`**: `nombre`, `email` (único), `passwordHash`, `nivel` (1.0–7.0), `elo`, `posicion` (`drive | reves | indiferente`), `ciudad`, `disponibilidad: Franja[]`, `rol` (`jugador | admin_club`), `clubId?` (solo `admin_club`).

- Los jugadores no tienen plan. El `clubId` del administrador va en el JWT para que los servicios y el gateway sepan qué plan aplicar.
- **Publica**: `jugador.creado`, `jugador.actualizado`, `jugador.eliminado`.
- **Consume**: `reserva.cancelada` → email a los jugadores (SendGrid); `elo.actualizado` → actualiza el ELO del perfil; `club.creado` / `club.eliminado` → asigna o quita el `clubId` al administrador.
- **Gateway**: throttling según el plan del club para peticiones de `admin_club` (cuota de API del plan); límite fijo para jugadores.
- **Avanzadas**: (a) rutas en el frontend · (d) SendGrid · (e) rate limit hacia SendGrid · (f) emite y valida JWT · (i) throttling en `/auth/login` · (j) métricas.

### P2 · Clubes/Pistas

Clubes, ubicación, horarios, fotos y pistas. Es la fuente de datos que replica Reservas.

| Método | Ruta | Respuestas |
|---|---|---|
| GET | `/api/v1/clubes?cerca=lat,lng` | 200 |
| GET | `/api/v1/clubes/{id}` | 200 · 404 |
| POST | `/api/v1/clubes` | 201 · 400 · 403 |
| PUT | `/api/v1/clubes/{id}` | 200 · 400 · 403 · 404 |
| DELETE | `/api/v1/clubes/{id}` | 204 · 403 · 404 |
| GET | `/api/v1/clubes/{id}/pistas` | 200 · 404 |
| POST | `/api/v1/clubes/{id}/pistas` | 201 · 400 · 403 · 404 |
| PUT | `/api/v1/clubes/{id}/pistas/{pistaId}` | 200 · 400 · 404 |
| DELETE | `/api/v1/clubes/{id}/pistas/{pistaId}` | 204 · 404 |

**Modelos**: `Club` (`nombre`, `direccion`, `geo {lat,lng}`, `horario: Franja[]`, `fotos: url[]`, `adminId`) · `Pista` (`clubId`, `nombre`, `tipo: cristal | muro`, `exterior: Boolean`, `precioHora`).

- **Publica**: `club.creado`, `club.eliminado`, `pista.creada`, `pista.actualizada`, `pista.eliminada`.
- **Externo**: S3 (fotos con URL prefirmada) y Google Maps Geocoding (dirección → coordenadas al guardar un club).
- **SPACE**: crea el contrato del club en SPACE al darlo de alta (plan Básico por defecto) y lo elimina al borrarlo. Aplica los límites de pistas y fotos y el destacado en `?cerca=` según el plan.
- **Avanzadas**: (a) rutas · (c) caché del geocoding y del listado · (d) S3 + Maps · (e) rate limit hacia Google Maps · (f) JWT + rol admin · (j) métricas.

### P3 · Reservas

Reservas con límites del plan y cancelación automática por lluvia.

| Método | Ruta | Respuestas |
|---|---|---|
| GET | `/api/v1/reservas?jugador=&fecha=` | 200 |
| GET | `/api/v1/reservas/{id}` | 200 · 404 |
| POST | `/api/v1/reservas` | 201 · 400 · 403 límite del plan del club · 409 pista ocupada |
| PUT | `/api/v1/reservas/{id}` | 200 · 400 · 404 · 409 |
| DELETE | `/api/v1/reservas/{id}` | 204 · 404 |

**Modelos**: `Reserva` (`pistaId`, `jugadorId`, `jugadores: id[]`, `inicio`, `fin`, `estado: confirmada | cancelada | cancelada_lluvia`, `precio`) · `PistaMV` (`pistaId`, `clubId`, `exterior`, `precioHora`, `geo`, `actualizadoEn`).

- **Consume**: `pista.*` → mantiene `PistaMV`.
- **Publica**: `reserva.creada`, `reserva.cancelada` (`motivo: lluvia | usuario | torneo_rechazado`).
- **SPACE**: comprueba el límite de reservas al mes y la antelación máxima según el plan **del club de la pista** (`PistaMV.clubId`).
- **Job de lluvia** (`node-cron`, cada hora): busca reservas en pistas exteriores de clubes con la funcionalidad de lluvia en su plan (Pro o Premium) en las próximas 24 h, consulta OpenWeather y, si la probabilidad de lluvia es ≥ 70 %, cancela la reserva y publica `reserva.cancelada`. Si OpenWeather no responde, el circuit breaker se abre y **no se cancela nada**.
- **Avanzadas**: (a) rutas · (b) vista materializada de pistas · (d) OpenWeather · (e) rate limit · (f) JWT · (g) circuit breaker hacia OpenWeather y Pistas · (j) métricas.

### P4 · Partidos/Torneos + Ranking

Partidos abiertos por nivel, resultados, torneos y ranking ELO.

| Método | Ruta | Respuestas |
|---|---|---|
| GET | `/api/v1/partidos?abiertos=true&nivel=` | 200 |
| GET | `/api/v1/partidos/{id}` | 200 · 404 |
| POST | `/api/v1/partidos` | 201 · 400 · 403 · 503 si Reservas no responde |
| PUT | `/api/v1/partidos/{id}` | 200 · 400 · 404 (incluye resultado) |
| DELETE | `/api/v1/partidos/{id}` | 204 · 404 |
| GET / POST / PUT / DELETE | `/api/v1/torneos[/{id}]` | 200/201/204 · 400 · 403 · 404 |
| GET | `/api/v1/ranking?ciudad=&categoria=&club=` | 200 (servido por la Lambda; `club=` solo para clubes Premium) |

**Modelos**: `Partido` (`torneoId?`, `reservaId`, `clubId`, `jugadores: id[4]`, `nivelObjetivo`, `estado: abierto | completo | jugado | aplazado`, `resultado: Set[]`) · `Torneo` (`clubId`, `nombre`, `categoria`, `fechaInicio`, `fechaFin`, `inscritos: Pareja[]`, `estado: pendiente | confirmado | rechazado`) · `JugadorMV` (`jugadorId`, `nivel`, `elo`).

- **Consume**: `jugador.*` y `elo.actualizado` → `JugadorMV`; `reserva.cancelada` → partido `aplazado`.
- **Llama a**: `POST /api/v1/reservas` en Reservas (con circuit breaker); Ranking (Lambda) al registrar un resultado.
- **Publica**: `partido.jugado`, `elo.actualizado` (con los ELO que devuelve Ranking).
- **SPACE**: según el plan del club organizador, limita los torneos al mes, activa el matchmaking por nivel en partidos abiertos y el ranking propio del club. El `clubId` del partido sale de la reserva que devuelve Reservas.
- **Saga "crear torneo"** (deshacer transacciones distribuidas): torneo en estado `pendiente` → se reserva una pista para cada partido → si falla alguna reserva, se borran (`DELETE`) las ya creadas y el torneo pasa a `rechazado`.
- **Avanzadas**: (a) rutas · (b) vista materializada de jugadores · (f) JWT · (g) circuit breaker hacia Reservas · (h) Ranking serverless · (i) feature toggle: matchmaking solo en clubes Pro/Premium · (j) métricas.

---

## 6. Contrato de eventos

Exchange `padelcloud.events` (tipo `topic`). La routing key es el `type` del evento. Cada consumidor tiene su propia cola.

```json
{
  "id": "uuid",
  "type": "reserva.cancelada",
  "version": 1,
  "occurredAt": "2026-12-02T10:00:00Z",
  "source": "reservas",
  "data": { }
}
```

| Evento | Productor | Consumidores | `data` |
|---|---|---|---|
| `jugador.creado/actualizado/eliminado` | Jugadores | Partidos | `jugadorId, nombre, nivel, elo` |
| `club.creado/eliminado` | Clubes/Pistas | Jugadores | `clubId, adminId, nombre` |
| `pista.creada/actualizada/eliminada` | Clubes/Pistas | Reservas | `pistaId, clubId, nombre, exterior, precioHora, geo` |
| `reserva.creada` | Reservas | (opcional) Partidos | `reservaId, pistaId, clubId, jugadores, inicio, fin` |
| `reserva.cancelada` | Reservas | Partidos, Jugadores | `reservaId, pistaId, clubId, jugadores, inicio, motivo` |
| `partido.jugado` | Partidos | (registro) | `partidoId, jugadores, resultado` |
| `elo.actualizado` | Partidos | Jugadores | `[{ jugadorId, elo }]` |

Los consumidores deben ser **idempotentes**: si llega dos veces el mismo `id`, se procesa solo una vez.

---

## 7. Pricing (SPACE)

**Los clientes de pago son los clubes.** Los jugadores usan la app gratis; lo que pueden hacer en un club depende del plan de ese club. En SPACE, cada contrato corresponde a un club (`clubId`). Precios y cifras son orientativos (propuesta).

| | Básico | Pro | Premium | Lo aplica |
|---|---|---|---|---|
| Precio orientativo | 0 €/mes | 29 €/mes | 59 €/mes | — |
| Pistas publicadas | 2 | 8 | Ilimitadas | P2 |
| Fotos del club | 3 | 10 | 30 | P2 |
| Destacado en «clubes cerca» | No | No | Sí | P2 |
| Reservas online al mes | 100 | 1.000 | Ilimitadas | P3 |
| Antelación máxima que puede ofrecer | 3 días | 7 días | 14 días | P3 |
| Cancelación automática por lluvia + aviso a los jugadores | No | Sí | Sí | P3 (+ email de P1) |
| Torneos al mes | No | 2 | Ilimitados | P4 |
| Partidos abiertos con matchmaking por nivel | No | Sí | Sí | P4 |
| Ranking propio del club | No | No | Sí | P4 (Lambda) |
| Peticiones a la API (extrafuncional) | Bajo | Medio | Alto | P1 (gateway) |
| Soporte (extrafuncional) | Email | 48 h | 24 h | — |

**Add-ons**: «Pack +2 pistas» (Básico y Pro) y «Pack +500 reservas al mes».

### Quién hace cada parte

SPACE tiene dos partes: **definir y gestionar el pricing** (una pareja, una vez, para todos) y **aplicar el plan** (cada servicio, en el punto donde ocurre la operación). Es el mismo esquema que el JWT: P1 lo emite y cada servicio lo valida.

| Parte | Quién | Qué incluye |
|---|---|---|
| Diseño y customer agreement | Entre todos, P2 responsable | Planes, add-ons y condiciones |
| Plataforma de pricing | **P2** | Especificación en Sphere · SPACE operativo · crear/eliminar el contrato de cada club · documento en `infra/pricing/` con la URL de SPACE, cómo se pasa la API key, los **nombres exactos** de funcionalidades y límites y ejemplos de peticiones · mock o datos de prueba para el resto |
| Aplicar el plan | **Cada pareja en su servicio** | Su propio cliente `src/clients/space.js` y sus comprobaciones, con tests que mockean SPACE: P1 throttling en el gateway · P2 pistas, fotos y destacado · P3 reservas al mes, antelación y lluvia · P4 torneos, matchmaking y ranking del club |
| Toggles en el frontend | Parte común del frontend (entre todos) | Mostrar u ocultar funciones según el plan del club |

**No hay middleware común de SPACE**: sería código de P2 dentro de los servicios de otras parejas (prohibido por el enunciado), dejaría a cada pareja sin código propio que enlazar en su `ENTREGA.md` y acoplaría los servicios entre sí. Lo que se comparte es el **contrato** (nombres y formato), igual que con los eventos de la sección 6.

---

## 8. Estructura del monorepo

Un único repositorio. Cada carpeta tiene dueño (pareja) y se protege con `.github/CODEOWNERS`.

```
docs/
  README.md           # cómo se documentan las decisiones
  <servicio>/         # jugadores, clubes, reservas, partidos, ranking, gateway, frontend, infra
    README.md         # propuesta → decisiones → desarrollo final (lo decide la pareja dueña)
    ENTREGA.md        # documento obligatorio de la pareja (P4: en docs/partidos/)
    APIS-EXTERNAS.md  # ficha técnica + análisis de la suscripción óptima de su API externa
services/
  jugadores/          # P1
  clubes/             # P2
  reservas/           # P3
  partidos/           # P4
  ranking/            # P4 (Lambda)
gateway/              # P1
frontend/
  src/features/<servicio>/   # rutas y vistas de cada pareja (dueña: la pareja del servicio)
  src/ (resto)               # parte común: router, layout, login, cliente HTTP (entre todos; sigue la guía de docs/frontend/)
infra/
  docker-compose.yml  # entorno completo (P1; cada pareja añade su servicio por PR)
  rabbitmq/           # P3
  monitoring/         # Prometheus + Grafana (P4)
  pricing/            # especificación SPACE/Sphere (P2)
.github/
  CODEOWNERS
  workflows/          # <servicio>.yml por pieza (dueña: su pareja) + integration.yml y deploy.yml (P1)
```

- Cada servicio es **independiente**: su propio `package.json`, `package-lock.json`, `Dockerfile` y `.env.example`. Sin npm workspaces ni paquetes compartidos.
- **No hay código común entre servicios** (p. ej. un `packages/common` con el middleware JWT o el sobre de eventos): lo escribiría una pareja y lo usarían otras, lo que choca con la regla de la sección 1. Cada servicio implementa el contrato por su cuenta.

### Estructura interna de cada servicio (`services/<servicio>/`)

```
src/
  app.js              # crea la app Express SIN listen (para tests in-process)
  server.js           # conecta Mongo y broker, arranca el servidor y los jobs
  config/             # variables de entorno validadas al arrancar
  routes/v1/          # rutas versionadas
  controllers/        # HTTP: entrada y salida, códigos de estado
  services/           # lógica de negocio (sin Express)
  models/             # esquemas Mongoose con validación
  middlewares/        # auth JWT, plan SPACE, errores, métricas
  clients/            # otros servicios y APIs externas (CB, rate limit, caché)
  events/             # publishers y consumers
openapi.yaml          # documentación de la API (servida en /api/v1/docs)
tests/
  component/          # in-process: supertest + mongodb-memory-server, con mocks de clientes
  outofprocess/       # contra el contenedor levantado con docker compose
Dockerfile
docker-compose.yml    # servicio + mongo (+ rabbit) para desarrollo aislado
.env.example
```

Endpoints técnicos en todos los servicios: `GET /health` y `GET /metrics`.

### Comandos (desde `services/<servicio>/`)

Scripts estándar en todos los `package.json`: `npm run dev` (nodemon), `npm start`, `npm run lint`, `npm test` (todos), `npm run test:component`, `npm run test:outofprocess`.

- Un solo fichero: `npx jest tests/component/reservas.test.js`
- Un solo test por nombre: `npx jest -t "devuelve 409 si la pista está ocupada"`
- Servicio aislado: `docker compose up --build` · Imagen: `docker build -t <servicio> .`
- Entorno completo (desde la raíz): `docker compose -f infra/docker-compose.yml up --build`

---

## 9. Convenciones

- **Nombres**: dominio en español (`jugadores`, `reservas`, `pista`); el resto del código en inglés.
- **REST estricto**: `POST` → 201 + cabecera `Location` · `PUT` reemplaza el recurso → 200 · `DELETE` → 204 · `GET` nunca modifica nada. Una semántica REST incorrecta limita la nota a un 4.
- **Errores** en JSON: `{ "error": "CODIGO", "message": "texto legible" }`.
- **Fechas** en ISO 8601 UTC. **IDs**: ObjectId de Mongo.
- **Validación** en el esquema Mongoose y en la entrada del controlador.
- **Secretos** solo en variables de entorno; nunca en el repositorio. Mantener `.env.example` actualizado.
- **Buenas prácticas evaluadas** (nivel > 5): diseño modular, métodos cortos, sin código repetido y responsabilidad única.
- **Ramas y PRs**: ver sección 11.
- **Commits** pequeños y frecuentes, con autoría clara (se evalúa la contribución individual), en formato Conventional Commits con el servicio como scope: `feat(reservas): cancelar por lluvia`, `fix(gateway): 401 sin token`, `test(partidos): saga de torneo`.
- **Horas** registradas en Clockify o Toggl desde el primer día.

---

## 10. Tests

- **Jest + supertest**. Escenarios **positivos y negativos** de cada función no trivial de la API.
- **In-process**: se importa `app.js` y se usa `mongodb-memory-server`; los clientes externos van mockeados.
- **Out-of-process**: peticiones HTTP contra el contenedor levantado con docker compose.
- **Mínimo 30 tests de componente** para el nivel 9 (⚠️ confirmar con el profesor si es por microservicio; asumimos que sí).
- Tests de integración entre servicios en el CI (avanzada de aplicación).

## 11. Ramas, CI y CD

### Ramas

| Rama | Vida | Para qué | Se fusiona en |
|---|---|---|---|
| `main` | permanente | Lo entregable y desplegado. Cada hito lleva un tag (`v0.5-2dic`, `v0.75-16dic`, `v1.0-entrega`) | — |
| `dev` | permanente | Integración de todas las parejas; aquí corren los tests de integración | `main` (PR de release) |
| `<servicio>/feat/<desc>` · `<servicio>/fix/<desc>` | corta (días) | Trabajo de una persona, sale de `dev` | `dev` |
| `hotfix/<desc>` | corta | Arreglo urgente sobre lo desplegado, sale de `main` | `main` y después `dev` |

Ejemplos: `reservas/feat/job-lluvia`, `jugadores/fix/login-401`, `infra/feat/grafana-dashboards`, `frontend/feat/reservas-calendario`.

- **Flujo normal**: rama desde `dev` → PR a `dev` → revisión de la otra persona de la pareja (CODEOWNERS) + CI en verde → *squash* o *merge*.
- **Release**: PR `dev → main` en cada hito (o cuando `dev` esté estable), con los tests de integración en verde → tag en `main`.
- **Protección** en `main` y `dev`: sin push directo, PR obligatorio, aprobación del code owner y checks obligatorios.
- Mantener la rama al día con `dev` (rebase o merge) antes de pedir revisión; ninguna rama de funcionalidad debería vivir más de una semana.

### CI/CD

- `.github/workflows/<servicio>.yml` se dispara solo si cambia su carpeta (`on.push.paths` / `on.pull_request.paths: ['services/<servicio>/**']`): `npm ci` → lint → tests → build de la imagen Docker.
- Push de imágenes a GHCR: tag `dev` al fusionar en `dev`; tag `latest` + versión al fusionar en `main`.
- `integration.yml` (P1): en PRs hacia `dev` y `main`, levanta `infra/docker-compose.yml` y ejecuta los tests de integración entre servicios.
- `deploy.yml` (P1): despliegue continuo desde `main` al entorno en la nube. Opcional si da tiempo: desplegar `dev` en un entorno de staging.

---

## 12. Niveles de nota

| Nivel | Requisitos acumulados |
|---|---|
| 5 | Microservicio básico completo · customer agreement con 3 planes en Sphere · ficha técnica de las APIs externas (con SendGrid) · documento por pareja · vídeo de demostración · presentación de 30 min |
| 7 | Aplicación básica (integración por backend, frontend común, SPACE) · OpenAPI · 3 avanzadas por microservicio |
| 9 | 30 tests de componente · análisis de la suscripción óptima de las APIs · 5 avanzadas por microservicio · 3 avanzadas de aplicación |
| 10 | 6 avanzadas por microservicio · 4 avanzadas de aplicación |

**Avanzadas de aplicación previstas**: add-ons ✅ · límites de uso ✅ · API Gateway con throttling y autenticación ✅ · despliegue continuo ✅ · de margen: tests de integración en CI, cola de mensajes, saga.

## 13. Documento de entrega por pareja (`docs/<servicio>/ENTREGA.md` o wiki)

1. Nivel de acabado al que se presenta.
2. Descripción de la aplicación.
3. Descomposición en microservicios, indicando cuál ha hecho la pareja.
4. Customer agreement.
5. Descripción de la API REST.
6. Justificación de cada requisito **con enlaces al código** donde se ve.
7. Horas dedicadas por cada persona.
8. Uso de la IA en el proyecto.

## 14. Calendario

| Fecha | Hito |
|---|---|
| 18 nov | Grupos y temática definidos ✅ |
| 2 dic | API al 50 %, diseño del frontend, borrador del customer agreement y pricing, servicios externos elegidos |
| 9/10 dic | API y frontend al 50 % |
| 16 dic | API al 100 %, integración y frontend al 50–75 % |
| 13 ene | **Entrega final** |

## 15. Pendiente de confirmar con el profesor

- [x] Uso de comunicación asíncrona (RabbitMQ). ✅ Validado.
- [ ] Que Ranking en Lambda cuente como microservicio serverless adicional de P4.
- [ ] Si el mínimo de 30 tests es por microservicio.
- [ ] Plataforma de despliegue.

---

## 16. Instrucciones para Claude Code

- Antes de trabajar en un servicio, **lee `docs/<servicio>/`**: sus decisiones prevalecen sobre la propuesta de este documento. Si una decisión nueva cambia la propuesta, apúntala allí.
- Antes de tocar nada, **pregunta (si no está claro) de qué pareja/servicio es la tarea** y trabaja **solo en las carpetas de esa pareja** (sección 8). No modifiques código de otras carpetas aunque el monorepo lo permita; si hace falta otro servicio, crea un mock o un cliente según los contratos de las secciones 5 y 6.
- Los ficheros compartidos (`infra/docker-compose.yml`, shell del frontend, workflows comunes de P1) solo se tocan para añadir lo propio del servicio, y en un PR aparte que revisará su dueño.
- Crea las ramas desde `dev` con el formato `<servicio>/feat/<desc>` y los commits con el scope del servicio (secciones 9 y 11). Nunca hagas push directo a `dev` ni a `main`.
- Sigue la estructura de la sección 8 y las convenciones de la sección 9.
- Cada endpoint nuevo va acompañado de: validación, tests positivos y negativos, actualización de `openapi.yaml` y métricas.
- Las llamadas a otros servicios o APIs externas van siempre en `src/clients/`, con circuit breaker o rate limit según corresponda.
- Las comprobaciones de plan usan el cliente de SPACE **propio del servicio** y los nombres de funcionalidades y límites documentados por P2 en `infra/pricing/`. El plan siempre es el **del club** implicado, nunca del jugador.
- Antes de dar algo por terminado: `npm test` en verde y `docker build` correcto, ejecutados desde la carpeta del servicio.
- Si un cambio afecta al contrato de eventos o de la API, avisa: hay que coordinarlo con la pareja que lo consume.
