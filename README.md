# Documentación de diseño

[CLAUDE.md](CLAUDE.md) es la **primera propuesta** del proyecto. La definición concreta de cada pieza la decide su pareja y se documenta en su carpeta:

| Dónde | Dueña |
|---|---|
| `docs/jugadores/` y `docs/gateway/` en [PadelCloud/jugadores](https://github.com/PadelCloud/jugadores) | P1 |
| `docs/clubes/` en [PadelCloud/clubes](https://github.com/PadelCloud/clubes) | P2 |
| `docs/reservas/` en [PadelCloud/reservas](https://github.com/PadelCloud/reservas) | P3 |
| `docs/partidos/` y `docs/ranking/` en [PadelCloud/partidos](https://github.com/PadelCloud/partidos) | P4 |
| [frontend/](frontend/) (guía de estilo y mockup) · [infra/](infra/) · [entregas/](entregas/), en este repo | compartidas (ver cada README) |
| Código del frontend: [PadelCloud/frontend](https://github.com/PadelCloud/frontend) | todos; `src/features/<servicio>/` de cada pareja |

## Entregas comunes

| Entrega | Contenido |
|---|---|
| [entregas/01-diseno/](entregas/01-diseno/) | Pricing, customer agreement, comunicación entre microservicios y reparto (definitivo) |

## Carpetas por servicio

Cada `README.md` sigue el mismo esquema: propuesta inicial → decisiones tomadas → desarrollo final → cambios en contratos compartidos. El documento de entrega obligatorio de cada pareja es `ENTREGA.md` en la carpeta de su servicio principal.
