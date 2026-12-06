# Reparto del trabajo

> Definitivo. Cada pareja es dueña de su microservicio y de su pieza de infraestructura: **nadie programa código de otra pareja**. Lo que una pareja necesita de otra se pide por su contrato ([comunicacion.md](comunicacion.md)) o con un mock.

## 1. Parejas

| Pareja | Integrantes | Microservicio | Infraestructura común |
|---|---|---|---|
| **P1** | Jesús Pons Moris ([@Jesus-Pons](https://github.com/Jesus-Pons)) · Esteban López Pérez ([@estlopper](https://github.com/estlopper)) | Jugadores (+ autenticación) | API Gateway · CI/CD, compose global y despliegue |
| **P2** | Ángel Manuel Ferrer Álvarez ([@angelmanuelferrer](https://github.com/angelmanuelferrer)) · Miguel Regidor García ([@mregidorgarcia](https://github.com/mregidorgarcia)) | Clubes/Pistas | Plataforma de pricing (Sphere + SPACE) |
| **P3** | Alberto Valenzuela Muñoz ([@AlbertoValenzuelaMunoz1](https://github.com/AlbertoValenzuelaMunoz1)) · Juan Rodríguez Salvador ([@jRodSal](https://github.com/jRodSal)) | Reservas | Broker de mensajes (RabbitMQ) |
| **P4** | Jesús Villalba ([@jesvii](https://github.com/jesvii)) · Juan Ramírez ([@Juanramire](https://github.com/Juanramire)) | Partidos/Torneos + Ranking (Lambda) | Prometheus + Grafana |

## 2. Qué hace cada pareja

### P1 · Jugadores + Gateway + CI/CD

| | |
|---|---|
| **API** | `POST /auth/login` · CRUD `/jugadores` |
| **Modelo** | `Jugador` (con `rol` y `clubId` para `admin_club`) |
| **Publica** | `jugador.creado`, `jugador.actualizado`, `jugador.eliminado` |
| **Consume** | `club.creado/eliminado` (asigna `clubId`), `reserva.cancelada` (email), `elo.actualizado` (ELO del perfil) |
| **API externa** | SendGrid, con rate limit y circuit breaker |
| **Plan (SPACE)** | Throttling del gateway por `peticionesMinuto` del club |
| **Gateway** | Enrutado `/api/v1/*` (incluido Ranking), validación JWT, throttling, `X-Request-Id` |
| **CI/CD** | `integration.yml` (tests de integración entre servicios), `deploy.yml` (despliegue continuo desde `main`), `infra/docker-compose.yml` |
| **Frontend** | Registro, login, perfil del jugador |
| **Avanzadas** | (a) rutas · (d) SendGrid · (e) rate limit · (f) JWT · (g) circuit breaker · (i) throttling en `/auth/login` · (j) métricas y panel |

### P2 · Clubes/Pistas + Pricing

| | |
|---|---|
| **API** | CRUD `/clubes` · CRUD `/clubes/{id}/pistas` · `GET`/`PUT /clubes/{id}/suscripcion` |
| **Modelos** | `Club`, `Pista` |
| **Publica** | `club.creado`, `club.eliminado`, `pista.creada`, `pista.actualizada`, `pista.eliminada` |
| **Consume** | — |
| **APIs externas** | AWS S3 (fotos, URL prefirmada) · Google Maps Geocoding, con caché, rate limit y circuit breaker |
| **Plan (SPACE)** | `maxPistas`, `maxFotos`, `destacadoCercania`; crea, cambia y elimina el contrato de cada club |
| **Pricing** | Especificación en Sphere, SPACE operativo en el compose, nombres y ejemplos en `pricing/` del repo `clubes`, mock para el resto, responsable del customer agreement |
| **Frontend** | Buscador de clubes, ficha del club, panel del club (pistas, fotos, suscripción) |
| **Avanzadas** | (a) rutas · (c) caché · (d) S3 + Maps · (e) rate limit · (f) JWT + rol admin · (g) circuit breaker · (j) métricas y panel |

### P3 · Reservas + RabbitMQ

| | |
|---|---|
| **API** | CRUD `/reservas` (cancelar = `PUT` con `estado: cancelada`; `DELETE` borra) |
| **Modelos** | `Reserva`, `PistaMV` |
| **Publica** | `reserva.creada`, `reserva.cancelada` |
| **Consume** | `pista.*` (mantiene `PistaMV`; `pista.eliminada` cancela reservas futuras) |
| **API externa** | OpenWeather, con rate limit, caché y circuit breaker |
| **Plan (SPACE)** | `reservasOnline`, `reservasMes`, `antelacionDias`, `cancelacionLluvia` |
| **Job** | Cancelación por lluvia cada hora |
| **RabbitMQ** | Contenedor en el compose, exchange, colas, enlaces y DLQ según [comunicacion.md §8](comunicacion.md#8-eventos-asíncronos) |
| **Frontend** | Calendario de disponibilidad, reservar, mis reservas, cancelar |
| **Avanzadas** | (a) rutas · (b) vista materializada · (d) OpenWeather · (e) rate limit · (f) JWT · (g) circuit breaker · (j) métricas y panel |

### P4 · Partidos/Torneos + Ranking + Monitorización

| | |
|---|---|
| **API** | CRUD `/partidos` (resultado con `PUT`) · CRUD `/torneos` · `GET /ranking` general y por club (Lambda) |
| **Modelos** | `Partido`, `Torneo`, `JugadorMV` · en la Lambda: `jugadores`, `participaciones`, `partidosProcesados` |
| **Categorías** | Define los tramos de `categoria` por `nivel` en `docs/ranking/` (los usan torneos y ranking) |
| **Publica** | `partido.jugado`, `elo.actualizado` |
| **Consume** | `jugador.*` (mantiene `JugadorMV`), `reserva.cancelada` (aplaza partidos) |
| **Llama a** | Reservas (`POST`/`DELETE`, circuit breaker) · Ranking (`POST /elo`) |
| **Plan (SPACE)** | `torneos`, `torneosMes`, `matchmaking`, `rankingClub` |
| **Saga** | Crear torneo con reserva de pistas y compensación |
| **Monitorización** | Prometheus y Grafana en el compose, scraping de todos los `/metrics`, panel general de la aplicación |
| **Frontend** | Partidos abiertos, unirse, resultados, torneos, ranking |
| **Avanzadas** | (a) rutas · (b) vista materializada · (f) JWT · (g) circuit breaker · (h) serverless · (i) toggle de rendimiento · (j) métricas y panel |

Partidos y Ranking se evalúan juntos como trabajo de P4.

## 3. Avanzadas de aplicación

| Avanzada | Responsable |
|---|---|
| Add-ons | P2 |
| Límites de uso | Todas, cada una en su servicio |
| API Gateway con throttling y autenticación | P1 |
| Tests de integración en el CI | P1 (cada pareja aporta los de sus flujos) |
| Despliegue continuo | P1 |
| Cola de mensajes | P3 (infraestructura) · todas (publicar y consumir) |
| Deshacer transacciones distribuidas (saga) | P4 |

## 4. Qué necesita cada pareja de las demás y cuándo

Las fechas son el último día para tenerlo en `main`. Hasta entonces, cada pareja trabaja con mocks del contrato.

| Fecha | Pareja | Entrega |
|---|---|---|
| **4 dic** | P1 | Par de claves RS256 **de desarrollo** y script para generar tokens de prueba (`jugador` y `admin_club`) |
| **4 dic** | P2 | Nombres de funcionalidades y límites en `pricing/` del repo `clubes` y mock de SPACE |
| **4 dic** | P3 | RabbitMQ en el compose con el exchange, las colas y la DLQ |
| **4 dic** | Todos | Guía de estilo del frontend (`frontend/` del repo `docs`) |
| **9 dic** | P1 | Gateway enrutando a todos los servicios · compose global con todos los servicios |
| **9 dic** | P2 | Eventos `pista.*` y `club.*` publicándose · SPACE real en el compose |
| **9 dic** | P3 | `POST` y `DELETE /reservas` funcionando (los necesita la saga de P4) |
| **9 dic** | P4 | Prometheus y Grafana en el compose |
| **9 dic** | Todos | Parte común del frontend: router, layout, login y cliente HTTP |
| **16 dic** | P1 | `integration.yml` y `deploy.yml` funcionando (requiere la plataforma de despliegue decidida) |
| **16 dic** | P3 | `reserva.cancelada` con todos los motivos |
| **16 dic** | P4 | `elo.actualizado` · panel general de Grafana |
| **16 dic** | Todos | Su panel de Grafana y los escenarios de integración de sus flujos |

## 5. Trabajo común

| Tarea | Quién |
|---|---|
| Parte común del frontend (router, layout, login, cliente HTTP con el token) | Entre todos |
| Guía de estilo del frontend; todas las pantallas la siguen | Entre todos |
| Pantallas de cada servicio (`frontend/src/features/<servicio>/`) | La pareja del servicio |
| Toggles del frontend según el plan del club | Parte común, entre todos |
| Ficha técnica y análisis de la suscripción óptima de cada API externa | Cada pareja la suya, en `docs/<servicio>/APIS-EXTERNAS.md` |
| Customer agreement | Entre todos, P2 responsable |
| Vídeo de demostración y presentación de 30 min | Entre todos |
| Documento de entrega de cada pareja | Cada pareja, en `docs/<servicio>/ENTREGA.md` |

**Sin código común entre servicios.** El cliente de SPACE, la validación del JWT, el middleware de errores y el publicador de eventos los escribe cada pareja en su servicio siguiendo el contrato. Se comparte el contrato, no el código.

## 6. Propiedad de repositorios

Un repositorio por pareja, uno para el frontend y otro para la documentación común en la organización [PadelCloud](https://github.com/PadelCloud) (cambio del 2026-12-06; antes era un monorepo).

| Repositorio | Pareja | Contenido |
|---|---|---|
| [jugadores](https://github.com/PadelCloud/jugadores) | P1 | Servicio Jugadores, gateway, `docker-compose.yml` global, `integration.yml` y `deploy.yml`, `docs/jugadores/` y `docs/gateway/` |
| [clubes](https://github.com/PadelCloud/clubes) | P2 | Servicio Clubes, `pricing/`, `docs/clubes/` |
| [reservas](https://github.com/PadelCloud/reservas) | P3 | Servicio Reservas, `rabbitmq/`, `docs/reservas/` |
| [partidos](https://github.com/PadelCloud/partidos) | P4 | Servicios Partidos y Ranking, `monitoring/`, `docs/partidos/` y `docs/ranking/` |
| [frontend](https://github.com/PadelCloud/frontend) | Entre todos | `src/features/<servicio>/` de la pareja del servicio (CODEOWNERS); el resto de `src/` entre todos |
| [docs](https://github.com/PadelCloud/docs) | Entre todos | CLAUDE.md, `entregas/`, guía de estilo y mockup (`frontend/`), `infra/` |
