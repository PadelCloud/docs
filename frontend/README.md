# Frontend común · decisiones de diseño

> **Pareja dueña:** parte común entre todos · pantallas de cada servicio, su pareja
>
> Esta carpeta la mantiene solo la pareja dueña. Lo que se decida aquí **prevalece** sobre la propuesta inicial de [CLAUDE.md](../CLAUDE.md#8-repositorios-y-estructura).

## 1. Propuesta inicial

Punto de partida: [CLAUDE.md](../CLAUDE.md#8-repositorios-y-estructura). Resume aquí lo que se acepta tal cual y lo que se quiere cambiar.

## 2. Decisiones tomadas

| Fecha | Decisión | Alternativas consideradas | Motivo |
|---|---|---|---|
| 2026-12-06 | React 19 + Vite + React Router 7, JavaScript (sin TypeScript) | Next.js, TypeScript | Lo que fija CLAUDE.md; SPA servida por nginx, sin servidor propio |
| 2026-12-06 | Cada feature se registra en `src/features/<servicio>/index.jsx` y el router común la descubre (`import.meta.glob`) | Un router central que edita cada pareja | Ninguna pareja toca código común ni de otra para añadir pantallas; las rutas de cada pareja están en su carpeta (cuenta para la avanzada (a)) |
| 2026-12-06 | Cliente HTTP común (`src/api/client.js`) con JWT, `X-Request-Id` y errores del formato común | Axios, un cliente por feature | Sin dependencias extra y un único sitio donde se gestiona el 401 |
| 2026-12-06 | Modo sin backend (`VITE_USE_MOCKS=true`) con mocks por feature en `features/<servicio>/mocks.js` | MSW, json-server | Cada pareja avanza su pantalla antes de tener su servicio desplegado; el código mock no se descarga en producción |
| 2026-12-06 | Toggles por plan con `PlanGate` y `plan/plans.js` (nombres de SPACE de pricing.md) | Pedir a SPACE desde el navegador | El frontend no tiene credenciales de SPACE; solo oculta o bloquea, y quien decide es cada servicio |
| 2026-12-06 | Sin librería de UI: componentes propios y CSS con tokens; iconos `lucide-react` | MUI, Tailwind | Aspecto propio y uniforme (ver §5) con poco peso |
| 2026-12-06 | Docker: build con Node y nginx que sirve la SPA y reenvía `/api/` al gateway (`GATEWAY_URL`) | Servir con Vite preview | Imagen pequeña y un solo origen para el navegador (sin CORS) |

## 3. Desarrollo final

Qué se ha implementado al final (endpoints, modelos, eventos, características avanzadas), con enlaces al código.

Estado actual de la parte común: ver [frontend/README.md](https://github.com/PadelCloud/frontend/blob/main/README.md) (estructura, cómo añade cada pareja sus pantallas, modo mock y Docker).

## 4. Cambios en contratos compartidos

Cambios que afectan a otras parejas (API, eventos, pricing): qué cambia, con quién se acordó y cuándo. Recuerda actualizar también CLAUDE.md.

## 5. Guía de estilo

Todas las pantallas la siguen para que la app tenga un aspecto uniforme. Viene del [mockup](mockup/) y está implementada en [frontend/src/styles/](https://github.com/PadelCloud/frontend/tree/main/src/styles/) y [frontend/src/components/](https://github.com/PadelCloud/frontend/tree/main/src/components/).

**Idea:** el mundo de la pista. Césped azul, líneas blancas y amarillo de pelota como acento escaso.

### Color (`tokens.css`)

| Token | Valor | Uso |
|---|---|---|
| `--court` | `#1c44c4` | Acción principal, barra lateral, enlaces |
| `--court-deep` / `--court-soft` | `#12318f` / `#e9eefc` | Hover / fondos suaves de selección |
| `--ball` | `#ddf247` | Acento: elemento activo, «tuyo», destacado. Nunca texto sobre blanco |
| `--ink`, `--ink-2`, `--ink-3` | `#0d1b2e`, `#3e4c63`, `#5f6b83` | Texto principal, secundario y apagado |
| `--ground`, `--surface`, `--line` | `#f1f3f7`, `#fff`, `#e1e5ec` | Fondo, tarjetas, bordes |
| `--rain` / `--ok` / `--warn` / `--bad` | `#0a7fa6` / `#157a55` / `#9a5a00` / `#b8322a` | Lluvia, éxito, aviso, error (cada uno con su `-soft` de fondo) |

### Tipografía

- **Archivo** (variable, incluida en el repo; sin peticiones a Google Fonts).
- Titulares y números tipo marcador: clase `.display` (anchura 72 %, peso 760). Tamaños `.h1`, `.h2`, `.h3`; texto 15 px; `.small` 13 px; `.tiny` 12 px.
- Números alineados con `.num` (cifras tabulares). Formato español con `utils/format.js` (`1.000`, `16 €`).

### Componentes base (`src/components/`)

| Componente | Cuándo |
|---|---|
| `Button` (`variant`: `court` principal, `ghost` secundario, `quiet`, `ball`, `danger`; `loading`) | Toda acción. Uno solo `court` por zona |
| `HoldButton` | Acciones destructivas (borrar, cancelar): hay que mantener pulsado |
| `Drawer` | Formularios de crear y editar (a la derecha en escritorio, abajo en móvil) |
| `useToast()` | Confirmar que algo se ha hecho (`ok`, `rain`, `bad`) |
| `Field`, `.input`, `.select`, `Segmented`, `Switch` | Formularios; los errores de validación van bajo su campo (`error.fieldError('campo')`) |
| `ErrorNotice` | Cualquier `ApiError`; con error de plan propone mejorar de plan |
| `Notice`, `.lock`, `PlanGate` | Avisos en línea y funciones fuera del plan |
| `.card`, `.chip-*`, `.list/.li`, `Meter`, `EmptyState`, `Skeleton`, `CourtArt`, `Avatar`, `PageHeader` | Estructura de las pantallas |

### Movimiento

- Curvas `--ease-out` en casi todo; nada de más de ~300 ms en respuestas a una acción.
- Al pulsar, los botones se hunden (`scale(.97)`); los hover solo con ratón (`@media (hover: hover)`).
- Listas con entrada escalonada (`.stagger` + `style={{ '--i': n }}`); indicadores de navegación y segmentados que se deslizan.
- `prefers-reduced-motion` respetado en todo.

### Textos

- En español, tuteando, frases cortas. Los botones dicen lo que hacen («Publicar pista», no «Aceptar»).
- Los errores explican qué hacer («Elimina 2 pistas antes de cambiar»), sin códigos ni jerga técnica.
