# Pricing de PadelCloud

> Definitivo · Responsable: P2 · Se especifica en Sphere y se sirve con SPACE.

## 1. Modelo de negocio

- **Los clientes de pago son los clubes.** Pagan una suscripción mensual por publicar sus pistas y gestionar reservas, partidos y torneos en PadelCloud.
- **Los jugadores usan la app gratis.** Lo que pueden hacer en un club depende del plan de ese club: por ejemplo, solo se cancela por lluvia en clubes Pro o Premium.
- En SPACE, **cada contrato corresponde a un club** y se identifica por su `clubId`.

## 2. Planes

| | **Básico** | **Pro** | **Premium** |
|---|---|---|---|
| Precio | 0 €/mes | 29 €/mes | 59 €/mes |
| Para quién | Club pequeño que quiere probar la app | Club con varias pistas y actividad regular | Club grande con competición propia |

### Funcionalidades y límites

| Característica | Básico | Pro | Premium | Tipo | Lo aplica |
|---|---|---|---|---|---|
| Pistas publicadas | 2 | 8 | Ilimitadas | Funcional · límite | P2 Clubes |
| Fotos del club | 3 | 10 | 30 | Funcional · límite | P2 Clubes |
| Destacado en «clubes cerca» | No | No | Sí | Funcional | P2 Clubes |
| Reservas online al mes | 100 | 1.000 | Ilimitadas | Funcional · límite | P3 Reservas |
| Antelación máxima de reserva | 3 días | 7 días | 14 días | Funcional · límite | P3 Reservas |
| Cancelación automática por lluvia y aviso a los jugadores | No | Sí | Sí | Funcional | P3 Reservas (+ email de P1) |
| Torneos al mes | No | 2 | Ilimitados | Funcional · límite | P4 Partidos |
| Partidos abiertos con matchmaking por nivel | No | Sí | Sí | Funcional | P4 Partidos |
| Ranking propio del club (el ranking general es gratis para todos) | No | No | Sí | Funcional | P4 Ranking |
| Peticiones a la API por minuto | 60 | 300 | 1.000 | **Extrafuncional** · límite | P1 Gateway |
| Soporte | Email, sin plazo | 48 h | 24 h | **Extrafuncional** | — |
| Disponibilidad objetivo mensual | 99 % | 99,5 % | 99,5 % | **Extrafuncional** | — |

### Add-ons

| Add-on | Precio | Disponible para | Efecto |
|---|---|---|---|
| **Pack +2 pistas** | 9 €/mes | Básico, Pro | +2 al límite de pistas publicadas (acumulable) |
| **Pack +500 reservas** | 15 €/mes | Básico, Pro | +500 al límite de reservas online al mes (acumulable) |

## 3. Nombres en SPACE

Todos los servicios usan **exactamente** estos nombres al consultar SPACE. P2 los mantiene en `pricing/` del repo `clubes` junto con la especificación de Sphere; si cambian, avisa a todas las parejas.

### Funcionalidades (*features*)

| Nombre | Qué activa | Planes |
|---|---|---|
| `pistas` | Publicar pistas | Todos |
| `fotosClub` | Subir fotos del club | Todos |
| `destacadoCercania` | Aparecer primero en `GET /clubes?cerca=` | Premium |
| `reservasOnline` | Reservar pistas desde la app | Todos |
| `cancelacionLluvia` | Job de cancelación por lluvia y aviso | Pro, Premium |
| `torneos` | Crear torneos | Pro, Premium |
| `matchmaking` | Partidos abiertos con emparejamiento por nivel | Pro, Premium |
| `rankingClub` | `GET /ranking?club=` | Premium |
| `apiAccess` | Acceso a la API (cuota por plan) | Todos |

### Límites de uso (*usage limits*)

| Nombre | Funcionalidad | Básico | Pro | Premium | Renovación |
|---|---|---|---|---|---|
| `maxPistas` | `pistas` | 2 | 8 | ∞ | No renovable (cuenta las pistas actuales) |
| `maxFotos` | `fotosClub` | 3 | 10 | 30 | No renovable |
| `reservasMes` | `reservasOnline` | 100 | 1.000 | ∞ | Mensual, el día 1 a las 00:00 UTC |
| `antelacionDias` | `reservasOnline` | 3 | 7 | 14 | Valor fijo del plan (no se consume) |
| `torneosMes` | `torneos` | 0 | 2 | ∞ | Mensual, el día 1 a las 00:00 UTC |
| `peticionesMinuto` | `apiAccess` | 60 | 300 | 1.000 | Cada minuto (la aplica el gateway) |

## 4. Cómo se aplica en cada servicio

1. El servicio identifica el **club implicado**: el `clubId` del JWT para un `admin_club`, el de la pista (`PistaMV.clubId`) para una reserva, el del torneo o partido en Partidos.
2. Antes de la operación, consulta a SPACE si el contrato de ese club tiene la funcionalidad y si le queda límite.
3. Si no la tiene, responde `403` con `FEATURE_NOT_IN_PLAN`. Si ha agotado el límite, `403` con `PLAN_LIMIT_EXCEEDED` (formato en [comunicacion.md](comunicacion.md#4-errores)).
4. Si la operación se completa y consume un límite renovable (`reservasMes`, `torneosMes`), el servicio **registra el consumo** en SPACE.
5. Si SPACE no responde, el servicio responde `503` y **no** ejecuta la operación (no se regalan funcionalidades del plan).

Cada pareja escribe su propio cliente de SPACE en `src/clients/space.js`; no hay código común (ver [reparto.md](reparto.md#5-trabajo-común)).

## 5. Cambios de plan

- **Subir de plan o añadir un add-on:** efecto inmediato.
- **Bajar de plan o quitar un add-on:** efecto al empezar el siguiente mes. **No se permite** si el club supera el límite del plan nuevo (por ejemplo, 5 pistas al bajar a Básico): se responde `409` con `PLAN_DOWNGRADE_CONFLICT` hasta que el club se ajuste.
- El cambio se hace con `PUT /api/v1/clubes/{id}/suscripcion` (P2) desde el panel del club.

## 6. Requisitos del enunciado que cubre

| Requisito | Dónde |
|---|---|
| Customer agreement con al menos 3 planes en Sphere, con características funcionales y extrafuncionales | Secciones 2 y 3 + [customer-agreement.md](customer-agreement.md) |
| Suscripción del usuario a un plan con autoadaptación mediante SPACE (aplicación básica) | Secciones 4 y 5 |
| Add-ons (avanzada de aplicación) | Sección 2, add-ons |
| Límites de uso (avanzada de aplicación) | Sección 3, límites de uso |
