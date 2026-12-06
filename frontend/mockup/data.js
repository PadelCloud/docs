/* Datos ficticios del mockup. Nada de esto sale de una API. */

const PLANS = {
  basico: { id: 'basico', nombre: 'Básico', precio: 0, para: 'Club pequeño que quiere probar la app', pistas: 2, fotos: 3, destacado: false, reservas: 100, antelacion: 3, lluvia: false, torneos: 0, matchmaking: false, rankingClub: false, api: 60, soporte: 'Email', sla: '99 %' },
  pro: { id: 'pro', nombre: 'Pro', precio: 29, para: 'Club con varias pistas y actividad regular', pistas: 8, fotos: 10, destacado: false, reservas: 1000, antelacion: 7, lluvia: true, torneos: 2, matchmaking: true, rankingClub: false, api: 300, soporte: '48 h', sla: '99,5 %' },
  premium: { id: 'premium', nombre: 'Premium', precio: 59, para: 'Club grande con competición propia', pistas: Infinity, fotos: 30, destacado: true, reservas: Infinity, antelacion: 14, lluvia: true, torneos: Infinity, matchmaking: true, rankingClub: true, api: 1000, soporte: '24 h', sla: '99,5 %' },
};

const SLOTS = ['09:00', '10:30', '12:00', '13:30', '15:00', '16:30', '18:00', '19:30', '21:00'];

/* Hoy en el mockup: domingo 29 nov 2026 */
const BASE = new Date(2026, 10, 29);
const DAYS = Array.from({ length: 15 }, (_, i) => {
  const d = new Date(BASE);
  d.setDate(BASE.getDate() + i);
  return {
    i,
    date: d,
    w: d.toLocaleDateString('es-ES', { weekday: 'short' }).replace('.', ''),
    n: d.getDate(),
    m: d.toLocaleDateString('es-ES', { month: 'short' }).replace('.', ''),
    long: d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }),
  };
});

/* Probabilidad de lluvia (OpenWeather simulado) por día y franja */
const RAIN = {
  1: [18, 22, 30, 52, 71, 81, 78, 58, 36],
  4: [64, 74, 70, 45, 25, 15, 10, 8, 6],
  8: [30, 35, 42, 48, 55, 52, 40, 30, 22],
};
function rainAt(day, slot) {
  if (RAIN[day]) return RAIN[day][slot];
  return [4, 5, 6, 8, 10, 12, 10, 8, 6][slot] + ((day * 7 + slot * 3) % 6);
}
function dayMaxRain(day) {
  return Math.max(...SLOTS.map((_, s) => rainAt(day, s)));
}

const CLUBS = [
  {
    id: 'guadalquivir', nombre: 'Club Pádel Guadalquivir', barrio: 'Triana', direccion: 'Calle Betis 41, Sevilla', dist: '1,2 km',
    turf: 'blue', planFixed: null, pos: { x: 41, y: 52 }, desde: 14, horario: '08:00 – 23:00',
    pistas: [
      { id: 'g1', nombre: 'Pista 1 · Central', tipo: 'cristal', exterior: true, precioHora: 16 },
      { id: 'g2', nombre: 'Pista 2', tipo: 'cristal', exterior: true, precioHora: 16 },
      { id: 'g3', nombre: 'Pista 3', tipo: 'muro', exterior: true, precioHora: 14 },
      { id: 'g4', nombre: 'Pista 4', tipo: 'cristal', exterior: true, precioHora: 16 },
      { id: 'g5', nombre: 'Pista 5 · Cubierta', tipo: 'cristal', exterior: false, precioHora: 20 },
      { id: 'g6', nombre: 'Pista 6 · Cubierta', tipo: 'cristal', exterior: false, precioHora: 20 },
    ],
    fotos: ['Pista central', 'Zona cubierta', 'Vestuarios', 'Cafetería', 'Pista 3 de muro', 'Escuela infantil', 'Torneo de verano'],
  },
  {
    id: 'nervion', nombre: 'Nervión Indoor Pádel', barrio: 'Nervión', direccion: 'Av. Eduardo Dato 12, Sevilla', dist: '2,8 km',
    turf: 'green', planFixed: 'premium', pos: { x: 66, y: 44 }, desde: 18, horario: '07:30 – 23:30',
    pistas: [
      { id: 'n1', nombre: 'Pista 1', tipo: 'cristal', exterior: false, precioHora: 20 },
      { id: 'n2', nombre: 'Pista 2', tipo: 'cristal', exterior: false, precioHora: 20 },
      { id: 'n3', nombre: 'Pista 3', tipo: 'cristal', exterior: false, precioHora: 20 },
      { id: 'n4', nombre: 'Pista 4 · Panorámica', tipo: 'cristal', exterior: false, precioHora: 24 },
    ],
    fotos: ['Nave principal', 'Panorámica', 'Recepción', 'Tienda'],
  },
  {
    id: 'cartuja', nombre: 'La Cartuja Sport', barrio: 'Isla de la Cartuja', direccion: 'Camino de los Descubrimientos 3, Sevilla', dist: '3,4 km',
    turf: 'teal', planFixed: 'pro', pos: { x: 33, y: 26 }, desde: 15,
    pistas: [
      { id: 'c1', nombre: 'Pista 1', tipo: 'cristal', exterior: true, precioHora: 15 },
      { id: 'c2', nombre: 'Pista 2', tipo: 'cristal', exterior: true, precioHora: 15 },
      { id: 'c3', nombre: 'Pista 3', tipo: 'muro', exterior: true, precioHora: 13 },
    ],
    fotos: ['Pistas', 'Terraza', 'Parking'],
  },
  {
    id: 'bellavista', nombre: 'Pádel Bellavista', barrio: 'Bellavista', direccion: 'Av. de Jerez 88, Sevilla', dist: '5,1 km',
    turf: 'clay', planFixed: 'pro', pos: { x: 58, y: 82 }, desde: 12,
    pistas: [
      { id: 'b1', nombre: 'Pista 1', tipo: 'muro', exterior: true, precioHora: 12 },
      { id: 'b2', nombre: 'Pista 2', tipo: 'muro', exterior: true, precioHora: 12 },
      { id: 'b3', nombre: 'Pista 3', tipo: 'cristal', exterior: false, precioHora: 16 },
    ],
    fotos: ['Pistas exteriores', 'Bar'],
  },
  {
    id: 'aljarafe', nombre: 'Aljarafe Pádel Club', barrio: 'Mairena del Aljarafe', direccion: 'Calle Nueva 7, Mairena', dist: '7,5 km',
    turf: 'blue', planFixed: 'basico', pos: { x: 13, y: 60 }, desde: 11,
    pistas: [
      { id: 'a1', nombre: 'Pista 1', tipo: 'muro', exterior: true, precioHora: 11 },
      { id: 'a2', nombre: 'Pista 2', tipo: 'muro', exterior: true, precioHora: 11 },
    ],
    fotos: ['Pistas', 'Entrada', 'Club social'],
  },
];

const PEOPLE = {
  me: { id: 'me', nombre: 'Lucía Marín', ini: 'LM', nivel: 3.5, elo: 1482, ciudad: 'Sevilla', posicion: 'reves', email: 'lucia.marin@example.com' },
  marta: { nombre: 'Marta Ruiz', ini: 'MR', c: '#0f6f7a', nivel: 3.5 },
  pablo: { nombre: 'Pablo Gómez', ini: 'PG', c: '#7a3fb0', nivel: 3.0 },
  sergio: { nombre: 'Sergio León', ini: 'SL', c: '#b4532f', nivel: 4.0 },
  ana: { nombre: 'Ana Torres', ini: 'AT', c: '#1f7a52', nivel: 3.5 },
  javi: { nombre: 'Javier Ortega', ini: 'JO', c: '#12318f', nivel: 4.5 },
  irene: { nombre: 'Irene Campos', ini: 'IC', c: '#a1366b', nivel: 2.5 },
  dani: { nombre: 'Dani Prieto', ini: 'DP', c: '#3d5a1e', nivel: 3.0 },
  rocio: { nombre: 'Rocío Vega', ini: 'RV', c: '#8a5a00', nivel: 4.5 },
  carmen: { nombre: 'Carmen Vidal', ini: 'CV', c: '#0b2370' },
};

const BOOKINGS = [
  { id: 'r1', club: 'guadalquivir', pista: 'g2', day: 1, slot: 5, jugadores: ['me', 'marta', 'pablo', 'sergio'], estado: 'confirmada' },
  { id: 'r2', club: 'nervion', pista: 'n4', day: 4, slot: 7, jugadores: ['me', 'ana', 'dani'], estado: 'confirmada' },
  { id: 'r3', club: 'guadalquivir', pista: 'g1', past: '24 nov', pastD: 24, pastM: 'nov', time: '18:00', jugadores: ['me', 'marta', 'ana', 'javi'], estado: 'cancelada_lluvia', lluvia: 84 },
  { id: 'r4', club: 'cartuja', pista: 'c3', past: '21 nov', pastD: 21, pastM: 'nov', time: '10:30', jugadores: ['me', 'pablo', 'irene', 'dani'], estado: 'confirmada', jugada: true },
  { id: 'r5', club: 'bellavista', pista: 'b3', past: '18 nov', pastD: 18, pastM: 'nov', time: '19:30', jugadores: ['me', 'sergio'], estado: 'cancelada' },
];

const MATCHES = [
  { id: 'm1', club: 'nervion', pista: 'n3', day: 1, slot: 7, nivel: [3.0, 4.0], a: ['marta', 'pablo'], b: ['ana', null] },
  { id: 'm2', club: 'guadalquivir', pista: 'g5', day: 2, slot: 8, nivel: [3.5, 3.5], a: ['sergio', null], b: ['dani', null] },
  { id: 'm3', club: 'cartuja', pista: 'c1', day: 3, slot: 6, nivel: [4.5, 5.0], a: ['javi', 'rocio'], b: ['sergio', null] },
  { id: 'm4', club: 'aljarafe', pista: 'a2', day: 4, slot: 1, nivel: [2.5, 3.0], a: ['irene', null], b: [null, null] },
  { id: 'm5', club: 'bellavista', pista: 'b3', day: 5, slot: 6, nivel: [3.0, 4.0], a: ['dani', 'ana'], b: [null, null] },
];

const TOURNAMENTS = [
  {
    id: 't1', club: 'guadalquivir', nombre: 'Open de Invierno', categoria: '3ª categoría', fechas: '12 – 14 dic', inscritos: 8, plazas: 8, estado: 'confirmado',
    bracket: [
      [
        [['Marín / Ruiz', [6, 6]], ['Gómez / Prieto', [3, 4]]],
        [['Torres / Campos', [4, 6, 5]], ['Ortega / Vega', [6, 3, 7]]],
        [['León / Navas', [7, 6]], ['Romero / Gil', [5, 2]]],
        [['Sanz / Ibáñez', [2, 3]], ['Molina / Peña', [6, 6]]],
      ],
      [
        [['Marín / Ruiz', [6, 7]], ['Ortega / Vega', [4, 5]]],
        [['León / Navas', [null]], ['Molina / Peña', [null]]],
      ],
      [
        [['Marín / Ruiz', [null]], ['Por decidir', [null]]],
      ],
    ],
  },
  {
    id: 't2', club: 'nervion', nombre: 'Liga Express Nervión', categoria: '2ª categoría', fechas: '19 dic', inscritos: 8, plazas: 8, estado: 'pendiente',
    saga: [
      ['Cuartos 1 · Pista 1 · 09:00', 'ok'], ['Cuartos 2 · Pista 2 · 09:00', 'ok'], ['Cuartos 3 · Pista 3 · 09:00', 'ok'], ['Cuartos 4 · Pista 4 · 09:00', 'ok'],
      ['Semifinal 1 · Pista 1 · 12:00', 'ok'], ['Semifinal 2 · Pista 2 · 12:00', 'run'], ['Final · Pista 4 · 18:00', 'wait'],
    ],
  },
  {
    id: 't3', club: 'cartuja', nombre: 'Torneo de Navidad', categoria: '4ª categoría', fechas: '22 – 23 dic', inscritos: 12, plazas: 16, estado: 'rechazado',
    saga: [
      ['Cuartos 1 · Pista 1 · 10:00', 'undo'], ['Cuartos 2 · Pista 2 · 10:00', 'undo'], ['Cuartos 3 · Pista 3 · 10:00', 'undo'], ['Cuartos 4 · Pista 1 · 11:30', 'fail'],
    ],
  },
];

const RANKING = [
  ['Javier Ortega', 'Nervión Indoor Pádel', 4.5, 41, 1712, 2],
  ['Rocío Vega', 'La Cartuja Sport', 4.5, 38, 1698, 0],
  ['Andrés Gil', 'Club Pádel Guadalquivir', 4.0, 52, 1655, -1],
  ['Sergio León', 'Club Pádel Guadalquivir', 4.0, 33, 1641, 3],
  ['Beatriz Sanz', 'Pádel Bellavista', 4.0, 29, 1630, -2],
  ['Hugo Navas', 'Nervión Indoor Pádel', 4.0, 47, 1618, 1],
  ['Elena Molina', 'Aljarafe Pádel Club', 3.5, 26, 1602, 4],
  ['Tomás Peña', 'La Cartuja Sport', 3.5, 31, 1597, 0],
];
const RANK_ME = [42, 'Lucía Marín', 'Club Pádel Guadalquivir', 3.5, 24, 1482, 3];
const RANK_NEAR = [
  [41, 'Ana Torres', 'Nervión Indoor Pádel', 3.5, 27, 1486, -1],
  [43, 'Marta Ruiz', 'Club Pádel Guadalquivir', 3.5, 30, 1479, 1],
];

const ELO_HISTORY = [1408, 1421, 1415, 1432, 1440, 1436, 1451, 1447, 1460, 1464, 1471, 1482];

const FEED = [
  ['rain', 'cloud-rain', 'Reserva cancelada por lluvia', 'Pista 1 · 24 nov 18:00 · 84 % de lluvia. Avisados 4 jugadores por email.', 'hace 5 d'],
  ['ok', 'calendar-check', 'Nueva reserva', 'Pista 2 · lun 30 nov 16:30 · Lucía Marín', 'hace 2 h'],
  ['court', 'trophy', 'Torneo confirmado', 'Open de Invierno · 8 parejas · 7 pistas reservadas', 'ayer'],
  ['', 'swords', 'Partido abierto completo', 'Pista 5 · mar 1 dic 21:00 · nivel 3.5', 'ayer'],
  ['', 'image', 'Foto subida', 'Torneo de verano', 'hace 3 d'],
];
