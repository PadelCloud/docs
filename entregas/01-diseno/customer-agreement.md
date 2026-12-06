# Customer agreement de PadelCloud

> Definitivo · Responsable: P2, revisado por todas las parejas · Los planes, precios y límites están en [pricing.md](pricing.md).

## 1. Partes y objeto

- **Proveedor:** PadelCloud.
- **Cliente:** el club de pádel que se da de alta en la plataforma, representado por su usuario administrador (`admin_club`).
- **Objeto:** el proveedor ofrece al club una plataforma en la nube para publicar sus pistas, gestionar reservas online, organizar partidos y torneos y comunicarse con los jugadores, con las funcionalidades del plan contratado.

Los **jugadores** son usuarios finales gratuitos. Aceptan las condiciones de uso de la app, pero no son parte de este acuerdo.

## 2. Descripción del servicio

| Área | Qué ofrece |
|---|---|
| Ficha del club | Datos, ubicación geolocalizada, horario y fotos |
| Pistas | Alta y gestión de pistas (cristal o muro, interior o exterior, precio por hora) |
| Reservas | Reserva online por los jugadores, con control de solapes y antelación máxima |
| Cancelación por lluvia | Cancelación automática de reservas en pistas exteriores cuando la previsión de lluvia es alta, con aviso por email |
| Partidos y torneos | Partidos abiertos por nivel, torneos con reserva automática de pistas, resultados y ranking ELO |
| API | Acceso a la API REST de PadelCloud con una cuota según el plan |

## 3. Planes y precios

- Tres planes: **Básico** (0 €/mes), **Pro** (29 €/mes) y **Premium** (59 €/mes).
- Dos add-ons: **Pack +2 pistas** (9 €/mes) y **Pack +500 reservas** (15 €/mes), para Básico y Pro.
- Las funcionalidades, límites y precios vigentes son los de la especificación publicada en Sphere ([pricing.md](pricing.md)).
- Todo club empieza en **Básico** al darse de alta.

## 4. Facturación y cambios de plan

- Facturación **mensual por adelantado**. Los precios incluyen impuestos.
- **Subir de plan o añadir add-ons:** efecto inmediato.
- **Bajar de plan o quitar add-ons:** efecto al inicio del siguiente mes. No se permite si el club supera los límites del plan nuevo hasta que se ajuste (por ejemplo, retirando pistas).

## 5. Límites de uso

- Los límites mensuales (reservas y torneos) se renuevan el **día 1 de cada mes a las 00:00 UTC**. Lo no consumido no se acumula.
- Al alcanzar un límite, la plataforma **rechaza** las nuevas operaciones de ese tipo e informa del motivo. Las ya hechas no se ven afectadas.
- La cuota de la API se aplica por minuto. Al superarla, las peticiones se rechazan temporalmente (`429`) indicando cuándo reintentar.

## 6. Nivel de servicio

| | Básico | Pro | Premium |
|---|---|---|---|
| Disponibilidad objetivo mensual | 99 % | 99,5 % | 99,5 % |
| Soporte | Email, sin plazo garantizado | Respuesta en 48 h laborables | Respuesta en 24 h |

- La disponibilidad se mide en los endpoints de salud (`/health`) de los servicios y excluye mantenimientos avisados con 48 h de antelación.
- Si no se cumple la disponibilidad objetivo de un mes, los clubes Pro y Premium pueden solicitar un crédito del 10 % de la cuota de ese mes.

## 7. Cancelación automática por lluvia (Pro y Premium)

- Aplica solo a **pistas exteriores** y a reservas que empiezan en las **próximas 24 h**.
- La reserva se cancela si la probabilidad de lluvia prevista por el proveedor meteorológico (OpenWeather) es **≥ 70 %**. La pista queda libre y los jugadores reciben un email.
- Si el proveedor meteorológico no está disponible, **no se cancela ninguna reserva**.
- La previsión es una estimación de un tercero: PadelCloud no responde de que finalmente llueva o no.

## 8. Obligaciones del club

- Mantener veraces los datos del club, las pistas, los horarios y los precios.
- Atender las reservas confirmadas en la plataforma.
- Usar la API dentro de la cuota del plan y no intentar eludir los límites.
- Custodiar las credenciales de su usuario administrador.

## 9. Datos personales

- PadelCloud trata los datos de jugadores y clubes solo para prestar el servicio (reservas, partidos, avisos por email), conforme al RGPD.
- El club solo accede a los datos de los jugadores necesarios para gestionar sus reservas, partidos y torneos.
- Las fotos se guardan en almacenamiento en la nube (AWS S3) y los emails se envían a través de SendGrid.

## 10. Baja

- El club puede darse de baja en cualquier momento desde su panel. La baja tiene efecto al final del mes ya pagado.
- Al darse de baja se eliminan sus pistas; **las reservas futuras se cancelan y se avisa a los jugadores**.
- El historial de partidos y el ranking de los jugadores se conservan sin datos del club.

## 11. Modificaciones

PadelCloud puede modificar planes y precios avisando con **30 días** de antelación. El club puede darse de baja antes de que el cambio entre en vigor sin coste adicional.
