# Mockup del frontend

Maqueta navegable de PadelCloud **sin backend**: todos los datos son ficticios (`data.js`) y nada se guarda.

## Cómo abrirlo

Desde esta carpeta:

```bash
python -m http.server 5180
```

y abre http://127.0.0.1:5180. También funciona abriendo `index.html` directamente. No necesita internet: la fuente y los iconos están en `vendor/`.

El botón **Mockup** (abajo a la derecha) permite:

- ver la app como **jugador** o como **admin de club**;
- cambiar el **plan del Club Pádel Guadalquivir** (Básico / Pro / Premium) y ver cómo cambian lluvia, antelación, torneos, matchmaking, ranking del club, límites de pistas y fotos;
- **mostrar qué pareja hace cada bloque** y qué endpoint lo alimenta.

## Pantallas (rutas)

| Ruta | Pantalla | Pareja |
|---|---|---|
| `#/login` | Login y registro | P1 |
| `#/inicio` | Inicio del jugador: próxima reserva con previsión de lluvia | Común (P3, P4, P1) |
| `#/clubes`, `#/clubes/:id` | Clubes cerca (mapa) y ficha con reserva de pista | P2 + P3 |
| `#/reservas` | Mis reservas (mantener pulsado para cancelar) | P3 |
| `#/partidos` | Partidos abiertos por nivel | P4 |
| `#/torneos` | Torneos, cuadro y estado de la saga | P4 |
| `#/ranking` | Ranking ELO | P4 |
| `#/perfil` | Perfil, ELO, disponibilidad y avisos | P1 |
| `#/club`, `#/club/pistas`, `#/club/suscripcion` | Panel del club, pistas y fotos, suscripción | P2 |

## Estilo

- **Mundo:** la pista de pádel. Azul de césped (`--court #1c44c4`), líneas blancas y amarillo de pelota (`--ball #ddf247`) como acento.
- **Tipografía:** Archivo, una sola familia; la versión condensada (`font-stretch: 72%`) para titulares y números tipo marcador.
- **Movimiento:** curvas `ease-out` fuertes, nada por encima de ~300 ms en interacciones, botones que se hunden al pulsar (`scale(.97)`), drawer y toasts con transiciones interrumpibles, y respeto a `prefers-reduced-motion`.

Los tokens están al principio de `styles.css`. Si el equipo da por buena esta dirección, se pasan a la guía de estilo de `docs/frontend/README.md`.

## Versión en un solo HTML

`python build.py` genera `docs/entregas/01-diseno/mockup-padelcloud.html` (unos 800 KB) con todo dentro: CSS, fuente, iconos, datos, JS y logos. Se abre con doble clic y **funciona sin internet**. Hay que volver a ejecutarlo tras cada cambio.

## Logo y recursos

- `assets/logo.png`: imagen original (símbolo y logo completo). No se usa directamente.
- `assets/logo-mark.png`: símbolo recortado con transparencia, para fondos claros (cabecera móvil y favicon).
- `assets/logo-mark-light.png`: el mismo símbolo con la nube en blanco, para fondos azules (barra lateral y login).
- `vendor/`: fuente Archivo (subconjunto latino, licencia OFL) e iconos Lucide 0.460.0 (licencia ISC), con sus licencias.
