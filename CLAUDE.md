# PadelCloud · Proyecto FIS (Máster M179, US · curso 2026/27)

> Documento de contexto del proyecto. Claude Code lo lee al abrir el repositorio: describe qué se construye, cómo se reparte y qué reglas hay que cumplir. Si algo de aquí choca con el enunciado oficial (`Proyecto-2027.pdf`), manda el enunciado.

> ⚠️ **Esto es una primera propuesta de proyecto, no el diseño cerrado.** Cada pareja decide la definición concreta de su microservicio y la documenta en `docs/<servicio>/` (propuesta, decisiones tomadas y desarrollo final). **Para un servicio concreto, lo que diga su carpeta `docs/<servicio>/` prevalece sobre este documento.** Lo que afecte a otras parejas (contratos de API y eventos de las secciones 5 y 6, pricing, estructura común) se acuerda entre todos y se actualiza aquí.

> ✅ **Definitivo:** el pricing, el customer agreement, la comunicación entre microservicios (formatos de respuesta y errores, autenticación, llamadas, eventos) y el reparto están cerrados en [`entregas/01-diseno/`](entregas/01-diseno/). **En esos temas, ese documento manda sobre este.**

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

Integrantes:

| Pareja | Integrantes (GitHub) |
|---|---|
| P1 | Jesús Pons Moris (`Jesus-Pons`) · Esteban López Pérez (`estlopper`) |
| P2 | Ángel Manuel Ferrer Álvarez (`angelmanuelferrer`) · Miguel Regidor García (`mregidorgarcia`) |
| P3 | Alberto Valenzuela Muñoz (`AlbertoValenzuelaMunoz1`) · Juan Rodríguez Salvador (`jRodSal`) |
| P4 | Jesús Villalba (`jesvii`) · Juan Ramírez (`Juanramire`) |

**Trabajo común**:

| Tarea | Quién |
|---|---|
| Parte común del frontend (router, layout, login, cliente HTTP con el token) | Entre todos |
| Guía de estilo del frontend (colores, tipografía, componentes base) en `frontend/` del repo `docs` | Se define entre todos y **todas las pantallas la siguen** para que la app tenga un aspecto uniforme |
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
| Repositorio | **Un repositorio por pareja + uno para el frontend** en la organización [PadelCloud](https://github.com/PadelCloud) (sección 8); ramas `main` + `dev` (sección 11) | Cada pareja es dueña de su repo entero; el frontend y la documentación común se comparten |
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

Códigos de estado comunes: `400` validación · `401` sin token o token inválido · `403` sin permiso o fuera del plan del club · `404` no existe · `409` conflicto · `429` throttling · `503` dependencia caída. Catálogo completo de códigos `error` en [comunicacion.md §4](entregas/01-diseno/comunicacion.md#4-errores).

Las **avanzadas** usan las letras de la lista del enunciado: (a) frontend con rutas · (b) materialized view · (c) caché · (d) API externa / S3 · (e) rate limit · (f) JWT · (g) circuit breaker / bulkhead · (h) serverless · (i) throttling / feature toggles para rendimiento · (j) métricas con panel. Las de cada servicio son **propuestas para llegar a 6 con margen**; cada pareja decide cuáles integra finalmente y lo deja en `docs/<servicio>/`.

- (a) solo cuenta si las rutas están en la parte del frontend que ha hecho esa pareja.
- (j) exige un **panel de Grafana propio** de cada pareja, no solo exponer `/metrics`.
- (d) exige una API "distinta de las de otros grupos": SendGrid y OpenWeather son muy usadas, así que no conviene depender solo de ellas para llegar a 6.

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
- **Avanzadas** (propuesta, 7): (a) rutas en el frontend · (d) SendGrid · (e) rate limit hacia SendGrid · (f) emite y valida JWT · (g) circuit breaker hacia SendGrid · (i) throttling en `/auth/login` · (j) métricas. Con (g) se llega a 6 aunque (d) no cuente.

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
| GET | `/api/v1/clubes/{id}/suscripcion` | 200 `{ plan, addOns }` · 403 · 404 |
| PUT | `/api/v1/clubes/{id}/suscripcion` | 200 · 400 · 403 · 404 (cambia plan y add-ons en SPACE) |

**Modelos**: `Club` (`nombre`, `direccion`, `geo {lat,lng}`, `horario: Franja[]`, `fotos: url[]`, `adminId`) · `Pista` (`clubId`, `nombre`, `tipo: cristal | muro`, `exterior: Boolean`, `precioHora`).

- **Publica**: `club.creado`, `club.eliminado`, `pista.creada`, `pista.actualizada`, `pista.eliminada`.
- **Externo**: S3 (fotos con URL prefirmada) y Google Maps Geocoding (dirección → coordenadas al guardar un club).
- **SPACE**: crea el contrato del club en SPACE al darlo de alta (plan Básico por defecto) y lo elimina al borrarlo. Aplica los límites de pistas y fotos y el destacado en `?cerca=` según el plan.
- **Suscripción**: `/clubes/{id}/suscripcion` es el flujo con el que el club contrata o cambia de plan y add-ons (requisito "suscripción del usuario a un plan" de la aplicación básica). Solo el `admin_club` de ese club. Va con su pantalla en el panel del club.
- **Avanzadas** (propuesta, 7): (a) rutas · (c) caché del geocoding y del listado · (d) S3 + Maps · (e) rate limit hacia Google Maps · (f) JWT + rol admin · (g) circuit breaker hacia Google Maps · (j) métricas.

### P3 · Reservas

Reservas con límites del plan y cancelación automática por lluvia.

| Método | Ruta | Respuestas |
|---|---|---|
| GET | `/api/v1/reservas?jugador=&fecha=` | 200 |
| GET | `/api/v1/reservas/{id}` | 200 · 404 |
| POST | `/api/v1/reservas` | 201 · 400 · 403 límite del plan del club · 409 pista ocupada |
| PUT | `/api/v1/reservas/{id}` | 200 · 400 · 404 · 409 (cancelar = PUT con `estado: cancelada`) |
| DELETE | `/api/v1/reservas/{id}` | 204 · 404 (borra de verdad: un GET posterior da 404) |

**Semántica REST** (una incorrecta limita la nota a 4): **cancelar no es borrar**. El usuario cancela con `PUT` y la reserva sigue existiendo con `estado: cancelada`; `DELETE` elimina el recurso y lo usa, por ejemplo, la saga de torneos para compensar.

**Modelos**: `Reserva` (`pistaId`, `jugadorId`, `jugadores: id[]`, `inicio`, `fin`, `estado: confirmada | cancelada | cancelada_lluvia`, `precio`) · `PistaMV` (`pistaId`, `clubId`, `exterior`, `precioHora`, `geo`, `actualizadoEn`).

- **Consume**: `pista.*` → mantiene `PistaMV`; `pista.eliminada` → cancela las reservas futuras de esa pista.
- **Publica**: `reserva.creada`, `reserva.cancelada` (`motivo: lluvia | usuario | eliminada | pista_eliminada`; `eliminada` cuando llega por `DELETE`).
- **SPACE**: comprueba el límite de reservas al mes y la antelación máxima según el plan **del club de la pista** (`PistaMV.clubId`).
- **Job de lluvia** (`node-cron`, cada hora): busca reservas en pistas exteriores de clubes con la funcionalidad de lluvia en su plan (Pro o Premium) en las próximas 24 h, consulta OpenWeather y, si la probabilidad de lluvia es ≥ 70 %, cancela la reserva y publica `reserva.cancelada`. Si OpenWeather no responde, el circuit breaker se abre y **no se cancela nada**.
- **Avanzadas** (propuesta, 7): (a) rutas · (b) vista materializada de pistas · (d) OpenWeather · (e) rate limit · (f) JWT · (g) circuit breaker hacia OpenWeather y Pistas · (j) métricas. Aunque (d) no cuente, quedan 6.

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
| GET | `/api/v1/ranking?ciudad=&categoria=` | 200 · ranking general, público y gratis (servido por la Lambda) |
| GET | `/api/v1/ranking?club={clubId}` | 200 · 403 si el club no es Premium · ranking del club (servido por la Lambda) |

**Modelos**: `Partido` (`torneoId?`, `reservaId`, `clubId`, `jugadores: id[4]`, `nivelObjetivo`, `estado: abierto | completo | jugado | aplazado`, `resultado: Set[]`) · `Torneo` (`clubId`, `nombre`, `categoria`, `fechaInicio`, `fechaFin`, `inscritos: Pareja[]`, `estado: pendiente | confirmado | rechazado`) · `JugadorMV` (`jugadorId`, `nombre`, `nivel`, `elo`, `ciudad`).

- **Consume**: `jugador.*` y `elo.actualizado` → `JugadorMV`; `reserva.cancelada` → partido `aplazado`.
- **Llama a**: `POST /api/v1/reservas` en Reservas (con circuit breaker); Ranking (Lambda) al registrar un resultado.
- **Publica**: `partido.jugado`, `elo.actualizado` (con los ELO que devuelve Ranking).
- **SPACE**: según el plan del club organizador, limita los torneos al mes, activa el matchmaking por nivel en partidos abiertos y el ranking propio del club. El `clubId` del partido sale de la reserva que devuelve Reservas.
- **Saga "crear torneo"** (deshacer transacciones distribuidas): torneo en estado `pendiente` → se reserva una pista para cada partido → si falla alguna reserva, se borran (`DELETE`) las ya creadas y el torneo pasa a `rechazado`.
- **Avanzadas** (propuesta, 7): (a) rutas · (b) vista materializada de jugadores · (f) JWT · (g) circuit breaker hacia Reservas · (h) Ranking serverless · (i) feature toggle **de rendimiento**: desactivar matchmaking y recálculo del ranking cuando haya mucha carga o la Lambda responda lento (el toggle por plan es de SPACE y no basta para (i)) · (j) métricas.
- Partidos y Ranking se evalúan **juntos** como trabajo de P4.

---

## 6. Comunicación entre servicios

> Resumen. El contrato **definitivo y detallado** (ejemplos de peticiones y respuestas, catálogo de errores, colas y enlaces, payloads de cada evento) está en [`entregas/01-diseno/comunicacion.md`](entregas/01-diseno/comunicacion.md). Cualquier cambio se acuerda con las parejas afectadas.

Dos mecanismos:

- **REST síncrono** cuando el que llama necesita la respuesta para seguir (crear una reserva, calcular el ELO).
- **Eventos asíncronos** (RabbitMQ) para avisar de que algo ha pasado y mantener las vistas materializadas.

Nadie lee la base de datos de otro servicio (sección 4).

### 6.1 Llamadas síncronas

| Origen → destino | Operación | Cuándo | Si falla |
|---|---|---|---|
| Frontend → Gateway → servicio | Todas las rutas `/api/v1/*` | Cada petición de usuario | Gateway responde `502`/`503` |
| Partidos → Reservas | `POST /api/v1/reservas` | Crear un partido o cada partido de un torneo | Circuit breaker abierto → `503` al cliente |
| Partidos → Reservas | `DELETE /api/v1/reservas/{id}` | Compensación de la saga de torneo | Reintento; si no, se registra para revisión manual |
| Partidos → Ranking (Lambda) | `POST /elo` (6.4) | Al registrar un resultado | Circuit breaker; el partido queda `jugado` con ELO pendiente y un job reintenta |
| Reservas → Clubes | `GET /api/v1/clubes/{clubId}/pistas/{pistaId}` | **Solo** si la pista aún no está en `PistaMV` (arranque o evento perdido); guarda el resultado en la MV | Circuit breaker abierto → `503` |
| Gateway, Clubes, Reservas, Partidos → SPACE | Evaluar funcionalidad o límite del club | Antes de cada operación sujeta al plan | Lo decide cada servicio y lo documenta (recomendado: denegar con `503`, no regalar el plan) |
| Clubes → SPACE | Crear / actualizar / eliminar contrato | Alta, cambio de suscripción y baja del club | `503`; el club no se da de alta sin contrato |

Reglas:

- Las llamadas entre servicios van **directas por la red interna** (URL en variables de entorno, p. ej. `RESERVAS_URL`), no pasan por el gateway.
- **Se reenvía el JWT del usuario** (`Authorization: Bearer ...`) para que el servicio destino aplique sus permisos.
- La Lambda se protege con una cabecera secreta (`x-api-key`) en variables de entorno.
- Todas las llamadas salen de `src/clients/` con timeout y circuit breaker (`opossum`).
- `POST /api/v1/reservas` recibe `clubId` y `pistaId` en el cuerpo, para que Reservas pueda pedir la pista a Clubes si no está en la MV.

### 6.2 Eventos

Exchange `padelcloud.events` (tipo `topic`). La routing key es el `type` del evento. Cada servicio consumidor tiene **una cola propia** (`<servicio>.events`) enlazada a las routing keys que le interesan.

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

| Evento | Productor | Consumidores → efecto | `data` |
|---|---|---|---|
| `jugador.creado/actualizado/eliminado` | Jugadores | Partidos → `JugadorMV` | `jugadorId, nombre, nivel, elo, ciudad` |
| `club.creado/eliminado` | Clubes | Jugadores → asigna o quita `clubId` al admin | `clubId, adminId, nombre` |
| `pista.creada/actualizada` | Clubes | Reservas → `PistaMV` | `pistaId, clubId, nombre, exterior, precioHora, geo` |
| `pista.eliminada` | Clubes | Reservas → borra de `PistaMV` y **cancela sus reservas futuras** (`motivo: pista_eliminada`) | `pistaId, clubId` |
| `reserva.creada` | Reservas | (opcional) Partidos | `reservaId, pistaId, clubId, jugadores, inicio, fin` |
| `reserva.cancelada` | Reservas | Partidos → partido `aplazado` · Jugadores → email | `reservaId, pistaId, clubId, jugadores, inicio, motivo` |
| `partido.jugado` | Partidos | (registro) | `partidoId, clubId, jugadores, resultado` |
| `elo.actualizado` | Partidos | Jugadores → ELO del perfil | `partidoId, elos: [{ jugadorId, elo }]` |

- `motivo` de `reserva.cancelada`: `lluvia | usuario | eliminada | pista_eliminada`.
- Al **borrar un club**, Clubes publica `pista.eliminada` por cada pista y después `club.eliminado`, así la cascada llega a Reservas.
- Partidos **ignora** `reserva.cancelada` de reservas que pertenecen a un torneo `rechazado`, porque las ha borrado él mismo en la saga.

Reglas de mensajería:

- **Idempotencia**: cada consumidor guarda los `id` procesados (colección `processed_events` con TTL). Si llega un `id` repetido, hace `ack` sin procesarlo.
- **Errores**: `ack` solo tras procesar. Si falla, `nack` con hasta 3 reintentos y luego la dead-letter queue `padelcloud.dlq`.
- **Publicación**: después de guardar en la base de datos. Si el broker no responde, se reintenta y se registra en el log. No se revierte la operación del usuario.
- **Versionado**: un cambio incompatible en `data` sube `version`; los consumidores ignoran versiones que no conocen.

### 6.3 Clave pública del JWT

- Jugadores firma con la clave **privada** (RS256), que solo existe en su entorno.
- La clave **pública** se reparte como variable de entorno `JWT_PUBLIC_KEY` a gateway y servicios (secretos del CI/despliegue y `.env` en local).
- Sin llamadas en tiempo de ejecución, así ningún servicio depende de que Jugadores esté levantado para validar tokens.
- Para probar en local, P1 publica pronto un par de claves de **desarrollo** y un script que genera tokens de prueba (`jugador` y `admin_club`).

### 6.4 Ranking (Lambda)

- **Persistencia propia** (DynamoDB o Atlas; lo decide P4): `jugadores` (`jugadorId, nombre, ciudad, nivel, categoria, elo, partidosJugados, victorias`), `participaciones` (`clubId + jugadorId, partidosJugados, victorias`) y `partidosProcesados` (idempotencia).
- `POST /elo` (lo llama Partidos):
  - Entrada: `{ partidoId, clubId, parejas: [[{ jugadorId, nombre, nivel, elo, ciudad }, …], […]], ganadora: 0|1 }`.
  - Calcula los nuevos ELO, actualiza jugadores y participaciones y devuelve `[{ jugadorId, elo }]`.
  - Es idempotente por `partidoId`.
- **Un único ELO por jugador.** Rutas públicas que el gateway enruta a la Function URL:
  - `GET /api/v1/ranking?ciudad=&categoria=` → **ranking general**, gratis para todos.
  - `GET /api/v1/ranking?club=` → **ranking del club**: jugadores con partidos en ese club, con sus partidos y victorias allí. Solo clubes Premium (`rankingClub`); si no, `403`.
- `categoria` se calcula a partir del `nivel`; los tramos los define P4 en `docs/ranking/`.
- Detalle y ejemplos en [comunicacion.md §7.4 y §7.5](entregas/01-diseno/comunicacion.md#74-partidos--ranking-lambda--calcular-elo).
- No usa RabbitMQ, porque Partidos la invoca de forma síncrona. Hay que justificarlo en la entrega (sección 12).

### 6.5 Flujos principales

**Crear reserva**

1. Frontend → Gateway (JWT, throttling) → `POST /reservas { clubId, pistaId, inicio, fin, jugadores }`.
2. Reservas lee `PistaMV`; si no está, `GET` a Clubes.
3. SPACE comprueba el límite de reservas al mes y la antelación del club.
4. Si hay solape devuelve `409`; si no, guarda.
5. Publica `reserva.creada` y responde `201`.

**Cancelación por lluvia** (cada hora)

1. El cron busca reservas confirmadas en pistas exteriores en las próximas 24 h.
2. Filtra por clubes con la funcionalidad de lluvia (SPACE).
3. Consulta OpenWeather por ubicación, con rate limit, caché y circuit breaker.
4. Si la probabilidad de lluvia es ≥ 70 %, pasa la reserva a `cancelada_lluvia` y publica `reserva.cancelada { motivo: lluvia }`.
5. Jugadores envía el email y Partidos aplaza el partido.

**Crear torneo (saga)**

1. `POST /torneos` guarda el torneo `pendiente`.
2. SPACE comprueba los torneos al mes del club.
3. Partidos hace un `POST /reservas` por cada partido.
   - Si todas van bien: torneo `confirmado`.
   - Si falla alguna: `DELETE` de las ya creadas y torneo `rechazado`.
4. Responde `201` con el estado final.

**Registrar resultado**

1. `PUT /partidos/{id}` con el resultado deja el partido `jugado`.
2. Partidos hace `POST /elo` a la Lambda.
3. Publica `partido.jugado` y `elo.actualizado`.
4. Jugadores actualiza el perfil y Partidos su `JugadorMV`.

**Alta de club**

1. `POST /clubes` → geocoding de la dirección → guarda.
2. Crea el contrato Básico en SPACE.
3. Publica `club.creado`.
4. Jugadores asigna el `clubId` al admin; aparece en su JWT en el **siguiente login**.

---

## 7. Pricing (SPACE)

**Los clientes de pago son los clubes.** Los jugadores usan la app gratis; lo que pueden hacer en un club depende del plan de ese club. En SPACE, cada contrato corresponde a un club (`clubId`). **Definitivo**; los nombres exactos en SPACE, los cambios de plan y el customer agreement están en [`entregas/01-diseno/`](entregas/01-diseno/pricing.md).

| | Básico | Pro | Premium | Lo aplica |
|---|---|---|---|---|
| Precio | 0 €/mes | 29 €/mes | 59 €/mes | — |
| Pistas publicadas | 2 | 8 | Ilimitadas | P2 |
| Fotos del club | 3 | 10 | 30 | P2 |
| Destacado en «clubes cerca» | No | No | Sí | P2 |
| Reservas online al mes | 100 | 1.000 | Ilimitadas | P3 |
| Antelación máxima que puede ofrecer | 3 días | 7 días | 14 días | P3 |
| Cancelación automática por lluvia + aviso a los jugadores | No | Sí | Sí | P3 (+ email de P1) |
| Torneos al mes | No | 2 | Ilimitados | P4 |
| Partidos abiertos con matchmaking por nivel | No | Sí | Sí | P4 |
| Ranking propio del club | No | No | Sí | P4 (Lambda) |
| Peticiones a la API por minuto (extrafuncional) | 60 | 300 | 1.000 | P1 (gateway) |
| Soporte (extrafuncional) | Email | 48 h | 24 h | — |

**Add-ons**: «Pack +2 pistas» (9 €/mes) y «Pack +500 reservas al mes» (15 €/mes), para Básico y Pro.

### Quién hace cada parte

SPACE tiene dos partes: **definir y gestionar el pricing** (una pareja, una vez, para todos) y **aplicar el plan** (cada servicio, en el punto donde ocurre la operación). Es el mismo esquema que el JWT: P1 lo emite y cada servicio lo valida.

| Parte | Quién | Qué incluye |
|---|---|---|
| Diseño y customer agreement | Entre todos, P2 responsable | Planes, add-ons y condiciones |
| Plataforma de pricing | **P2** | Especificación en Sphere · SPACE operativo · crear/eliminar el contrato de cada club · documento en `pricing/` del repo `clubes` con la URL de SPACE, cómo se pasa la API key, los **nombres exactos** de funcionalidades y límites y ejemplos de peticiones · mock o datos de prueba para el resto |
| Aplicar el plan | **Cada pareja en su servicio** | Su propio cliente `src/clients/space.js` y sus comprobaciones, con tests que mockean SPACE: P1 throttling en el gateway · P2 pistas, fotos y destacado · P3 reservas al mes, antelación y lluvia · P4 torneos, matchmaking y ranking del club |
| Toggles en el frontend | Parte común del frontend (entre todos) | Mostrar u ocultar funciones según el plan del club |

**No hay middleware común de SPACE**: sería código de P2 dentro de los servicios de otras parejas (prohibido por el enunciado), dejaría a cada pareja sin código propio que enlazar en su `ENTREGA.md` y acoplaría los servicios entre sí. Lo que se comparte es el **contrato** (nombres y formato), igual que con los eventos de la sección 6.

---

## 8. Repositorios y estructura

Organización [PadelCloud](https://github.com/PadelCloud) en GitHub, repositorios públicos (en el plan gratuito, la protección de ramas y CODEOWNERS solo funcionan en públicos). *Decidido el 2026-12-06: sustituye al monorepo inicial (`angelmanuelferrer/padelcloud`).*

| Repositorio | Dueña | Contenido |
|---|---|---|
| [docs](https://github.com/PadelCloud/docs) | Todos | **Documentación común**: este CLAUDE.md, `entregas/` (definitivo), guía de estilo y mockup del frontend, `infra/` |
| [frontend](https://github.com/PadelCloud/frontend) | Todos (cada `src/features/<servicio>/` de su pareja, por CODEOWNERS) | Frontend común |
| [jugadores](https://github.com/PadelCloud/jugadores) | P1 | Servicio Jugadores, API Gateway, `docker-compose` global, tests de integración y despliegue |
| [clubes](https://github.com/PadelCloud/clubes) | P2 | Servicio Clubes/Pistas y plataforma de pricing (`pricing/`: Sphere, SPACE, nombres exactos) |
| [reservas](https://github.com/PadelCloud/reservas) | P3 | Servicio Reservas y configuración de RabbitMQ |
| [partidos](https://github.com/PadelCloud/partidos) | P4 | Servicio Partidos/Torneos, Ranking (Lambda) y Prometheus/Grafana |

Estructura de cada repositorio de pareja:

```
services/<servicio>/   # uno o varios (P1: jugadores + gateway · P4: partidos + ranking)
docs/
  <servicio>/
    README.md          # propuesta → decisiones → desarrollo final
    ENTREGA.md         # documento obligatorio de la pareja
    APIS-EXTERNAS.md   # ficha técnica + análisis de la suscripción óptima de su API externa
<infra propia>/        # P1: docker-compose.yml global · P2: pricing/ · P3: rabbitmq/ · P4: monitoring/
.github/workflows/     # CI del repo (P1 además integration.yml y deploy.yml)
```

Repositorio `frontend`:

```
src/features/<servicio>/   # rutas y vistas de cada pareja (dueña: la pareja del servicio)
src/ (resto)               # parte común: router, layout, login, cliente HTTP (entre todos)
```

Repositorio `docs`:

```
CLAUDE.md
entregas/01-diseno/   # definitivo: pricing, customer agreement, comunicación y reparto
frontend/             # guía de estilo y mockup
infra/
```

- El `docker-compose` global (P1) usa las **imágenes publicadas en GHCR** de cada repo, no rutas a carpetas de otro repo.
- Cada servicio es **independiente**: su propio `package.json`, `package-lock.json`, `Dockerfile` y `.env.example`. Sin npm workspaces ni paquetes compartidos.
- **No hay código común entre servicios** (p. ej. un `packages/common` con el middleware JWT o el sobre de eventos): lo escribiría una pareja y lo usarían otras, lo que choca con la regla de la sección 1. Cada servicio implementa el contrato por su cuenta.

### Estructura interna de cada servicio (`services/<servicio>/` en el repo de su pareja)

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
- Entorno completo: `docker compose up` con el `docker-compose.yml` global del repo `jugadores` (P1)

---

## 9. Convenciones

- **Nombres**: dominio en español (`jugadores`, `reservas`, `pista`); el resto del código en inglés.
- **REST estricto**: `POST` → 201 + cabecera `Location` · `PUT` reemplaza el recurso → 200 · `DELETE` → 204 · `GET` nunca modifica nada. Una semántica REST incorrecta limita la nota a un 4.
- **Errores** en JSON: `{ "error": "CODIGO", "message": "texto legible", "details": [{ "field", "message" }], "requestId": "..." }`, con los códigos del catálogo de [comunicacion.md §4](entregas/01-diseno/comunicacion.md#4-errores).
- **Trazabilidad**: cabecera `X-Request-Id` registrada en los logs y reenviada en las llamadas a otros servicios.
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

- Cada repo tiene su CI en `.github/workflows/` (si tiene varias piezas, filtrado por carpeta con `paths`): `npm ci` → lint → tests → build de la imagen Docker.
- Push de imágenes a GHCR: tag `dev` al fusionar en `dev`; tag `latest` + versión al fusionar en `main`.
- `integration.yml` (P1): en PRs hacia `dev` y `main`, levanta el `docker-compose.yml` global con las imágenes de GHCR y ejecuta los tests de integración entre servicios.
- `deploy.yml` (P1): despliegue continuo desde `main` al entorno en la nube. Opcional si da tiempo: desplegar `dev` en un entorno de staging.

---

## 12. Niveles de nota

| Nivel | Requisitos acumulados |
|---|---|
| 5 | Microservicio básico completo · customer agreement con 3 planes en Sphere · ficha técnica de las APIs externas (con SendGrid) · documento por pareja · vídeo de demostración · presentación de 30 min |
| 7 | Aplicación básica (integración por backend, frontend común, SPACE) · OpenAPI · 3 avanzadas por microservicio |
| 9 | 30 tests de componente · análisis de la suscripción óptima de las APIs · 5 avanzadas por microservicio · 3 avanzadas de aplicación |
| 10 | 6 avanzadas por microservicio · 4 avanzadas de aplicación |

**Avanzadas de aplicación previstas** (7 para 4 necesarias): add-ons (P2) · límites de uso (todas) · API Gateway con throttling y autenticación (P1) · despliegue continuo (P1) · tests de integración en CI (P1) · cola de mensajes (P3, validada) · saga (P4).

- **Cola de mensajes**: el enunciado pide justificar si no la usan todos los servicios. Ranking (Lambda) no la usa porque Partidos lo invoca de forma síncrona al registrar un resultado; hay que justificarlo en la documentación.

**Requisitos del nivel 5 que pueden tumbar a todos** aunque haya avanzadas de sobra: semántica REST correcta (si no, nota máxima 4), **desplegado y accesible en la nube** y GitHub Flow.

**Contribución individual**: cada persona necesita commits propios **de código** en su servicio y horas registradas; los commits de documentación hechos entre todos no cuentan como aportación de código. Las tareas de infraestructura cuentan para la matrícula de honor.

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
- [x] Que Ranking en Lambda cuente como microservicio serverless adicional de P4. ✅ Es la avanzada (h) de la lista del enunciado.
- [ ] Si el mínimo de 30 tests es por microservicio o por pareja (P4 tiene Partidos + Ranking).
- [ ] Si la rama `dev` permanente es aceptable como **GitHub Flow** (requisito del nivel 5). Si no, se quita `dev` y los PR van directos a `main`.
- [ ] Si SendGrid y OpenWeather cuentan para (d) "API externa distinta de las de otros grupos".
- [ ] Si hay nota mínima en las pruebas o en el proyecto para hacer media.

## 15.b Pendiente de decidir entre todos

- [ ] **Plataforma de despliegue** (requisito del nivel 5 para todas las parejas; bloquea el CD de P1). Decidir esta semana.

---

## 16. Instrucciones para Claude Code

- Antes de trabajar en un servicio, **lee `docs/<servicio>/`**: sus decisiones prevalecen sobre la propuesta de este documento. Si una decisión nueva cambia la propuesta, apúntala allí.
- Antes de tocar nada, **pregunta (si no está claro) de qué pareja/servicio es la tarea** y trabaja **solo en el repositorio de esa pareja** (en `frontend`, solo en su `src/features/<servicio>/`; sección 8). No modifiques código de otras parejas; si hace falta otro servicio, crea un mock o un cliente según los contratos de las secciones 5 y 6.
- Los ficheros compartidos (`docker-compose.yml` global de P1, parte común del frontend, workflows de P1) solo se tocan para añadir lo propio del servicio, y en un PR aparte que revisará su dueño.
- Crea las ramas desde `dev` con el formato `<servicio>/feat/<desc>` y los commits con el scope del servicio (secciones 9 y 11). Nunca hagas push directo a `dev` ni a `main`.
- Sigue la estructura de la sección 8 y las convenciones de la sección 9.
- Cada endpoint nuevo va acompañado de: validación, tests positivos y negativos, actualización de `openapi.yaml` y métricas.
- Las llamadas a otros servicios o APIs externas van siempre en `src/clients/`, con circuit breaker o rate limit según corresponda.
- Las comprobaciones de plan usan el cliente de SPACE **propio del servicio** y los nombres de funcionalidades y límites documentados por P2 en `pricing/` del repo `clubes`. El plan siempre es el **del club** implicado, nunca del jugador.
- Antes de dar algo por terminado: `npm test` en verde y `docker build` correcto, ejecutados desde la carpeta del servicio.
- Si un cambio afecta al contrato de eventos o de la API, avisa: hay que coordinarlo con la pareja que lo consume.
