/* PadelCloud · mockup. Router por hash, sin backend. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const TURF = {
    blue: ['#1c44c4', '#1739a3'],
    green: ['#1f7a52', '#196444'],
    clay: ['#b4532f', '#984426'],
    teal: ['#0f6f7a', '#0c5b64'],
  };

  const state = {
    role: 'jugador',
    plan: 'pro',
    addons: { pistas: false, reservas: false },
    owners: false,
    day: 1,
    mine: new Set(['g2|1|5']),
    bookings: BOOKINGS.map((b) => ({ ...b })),
    resTab: 'proximas',
    matchFilter: 'nivel',
    joined: new Set(),
    justJoined: null,
    torneo: 't1',
    rankCat: '3ª',
    rankClub: '',
    loginMode: 'login',
    acct: 'jugador',
    prevRoute: null,
    draft: null,
    logo: null,
  };

  /* ---------- Utilidades ---------- */
  const ic = (n, c = '') => `<i data-lucide="${n}" class="ic ${c}" aria-hidden="true"></i>`;
  const eur = (n) => n.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
  const num = (n) => (n === Infinity ? '∞' : n.toLocaleString('es-ES', { useGrouping: true, minimumGroupingDigits: 1 }));
  const club = (id) => CLUBS.find((c) => c.id === id);
  const pistaOf = (c, id) => c.pistas.find((p) => p.id === id);
  const planKey = (id) => club(id).planFixed || state.plan;
  const planOf = (id) => PLANS[planKey(id)];
  const person = (k) => (k === 'me' ? PEOPLE.me : PEOPLE[k]);
  const firstName = (k) => (k === 'me' ? 'Tú' : person(k).nombre.split(' ')[0]);
  const own = (s) => `data-owner="${s}"`;
  const slotEnd = (s) => {
    const [h, m] = SLOTS[s].split(':').map(Number);
    const t = h * 60 + m + 90;
    return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
  };
  const busy = (pi, d, s) => ((pi + 1) * 31 + d * 17 + s * 13) % 7 < (s >= 6 ? 4 : 2);
  const distKm = (c) => parseFloat(c.dist.replace(',', '.'));
  const icons = () => window.lucide && window.lucide.createIcons();

  function av(k, cls = '') {
    if (!k) return `<span class="av av-empty ${cls}">${ic('plus', 'ic-sm')}</span>`;
    const p = person(k);
    if (k === 'me') return `<span class="av av-me ${cls}" title="Tú">${p.ini}</span>`;
    return `<span class="av ${cls}" style="--c:${p.c}" title="${p.nombre}">${p.ini}</span>`;
  }

  function limits() {
    const p = PLANS[state.plan];
    const extra = state.plan !== 'premium';
    return {
      pistas: p.pistas + (extra && state.addons.pistas ? 2 : 0),
      reservas: p.reservas + (extra && state.addons.reservas ? 500 : 0),
      fotos: p.fotos,
      torneos: p.torneos,
    };
  }
  const myClub = () => club('guadalquivir');
  const publishedPistas = (c) => (c.id === 'guadalquivir' ? c.pistas.slice(0, limits().pistas) : c.pistas);
  const visibleFotos = (c) => c.fotos.slice(0, planOf(c.id).fotos);

  /* ---------- Ilustraciones ---------- */
  function court({ turf = 'blue', tipo = 'cristal', players = null, ball = false } = {}) {
    const [f, d] = TURF[turf];
    const wall = tipo === 'muro' ? 'rgba(238,233,222,.95)' : 'rgba(255,255,255,.92)';
    const ww = tipo === 'muro' ? 5 : 3.2;
    let dots = '';
    if (players) {
      const pos = [[72, 42], [72, 88], [168, 42], [168, 88]];
      dots = players
        .map((k, i) => {
          const [x, y] = pos[i];
          if (!k) return `<circle cx="${x}" cy="${y}" r="8.5" fill="none" stroke="rgba(255,255,255,.7)" stroke-width="1.2" stroke-dasharray="2 2"/>`;
          const p = person(k);
          const fill = k === 'me' ? '#ddf247' : p.c;
          const tc = k === 'me' ? '#0d1b2e' : '#fff';
          return `<circle cx="${x}" cy="${y}" r="9.5" fill="${fill}" stroke="#fff" stroke-width="1.6"/><text x="${x}" y="${y + 2.7}" text-anchor="middle" font-size="7.6" font-weight="700" fill="${tc}" font-family="Archivo, sans-serif">${p.ini}</text>`;
        })
        .join('');
    }
    const ballSvg = ball
      ? `<circle class="ripple" cx="163" cy="46" r="0" fill="none" stroke="#ddf247" stroke-width="1.4" opacity="0">
           <animate attributeName="r" from="1" to="16" dur="0.7s" begin="indefinite" fill="freeze" calcMode="spline" keyTimes="0;1" keySplines="0.2 0.8 0.3 1"/>
           <animate attributeName="opacity" from="0.95" to="0" dur="0.7s" begin="indefinite" fill="freeze"/>
         </circle>
         <circle class="ball" r="4.6" cx="0" cy="0" fill="#ddf247" stroke="#9fb417" stroke-width=".8" transform="translate(66 90)">
         </circle>
         <g class="ball-anim" style="display:none">
           <circle r="4.6" fill="#ddf247" stroke="#9fb417" stroke-width=".8">
             <animateMotion dur="2.1s" begin="indefinite" fill="freeze" calcMode="linear" path="M 66 90 Q 112 28 163 46 Q 193 38 214 30 Q 205 50 186 60"/>
             <animate attributeName="r" values="4.6;8.2;4.6;6;4.8;5.4;4.6" keyTimes="0;0.27;0.53;0.66;0.79;0.9;1" dur="2.1s" begin="indefinite" fill="freeze"/>
           </circle>
         </g>`
      : '';
    return `<svg class="court-svg" viewBox="0 0 240 130" role="img" aria-label="Pista de pádel vista desde arriba">
      <rect width="240" height="130" fill="${d}"/>
      <rect x="20" y="15" width="200" height="100" fill="${f}"/>
      <g stroke="rgba(255,255,255,.85)" stroke-width="1.3" fill="none">
        <line x1="50.5" y1="15" x2="50.5" y2="115"/><line x1="189.5" y1="15" x2="189.5" y2="115"/>
        <line x1="50.5" y1="65" x2="189.5" y2="65"/>
      </g>
      <g stroke="rgba(255,255,255,.5)" stroke-width="1.6" stroke-dasharray="1.5 2.5"><line x1="40" y1="15" x2="200" y2="15"/><line x1="40" y1="115" x2="200" y2="115"/></g>
      <g stroke="${wall}" stroke-width="${ww}" fill="none" stroke-linecap="square"><polyline points="40,15 20,15 20,115 40,115"/><polyline points="200,15 220,15 220,115 200,115"/></g>
      <line x1="120" y1="9" x2="120" y2="121" stroke="#fff" stroke-width="2.2"/>
      <circle cx="120" cy="9" r="2.6" fill="#fff"/><circle cx="120" cy="121" r="2.6" fill="#fff"/>
      ${dots}${ballSvg}
    </svg>`;
  }

  function photoArt(i, turf, caption) {
    const isCourt = /pista|torneo|zona|panor|nave/i.test(caption);
    if (!isCourt) {
      return `<div class="photo" style="--ph:${['#dfe5ee', '#e7e2da', '#dde8e1', '#e5dfe9'][i % 4]}">${ic('image', 'ic-lg muted')}<span class="cap">${caption}</span></div>`;
    }
    const [f, d] = TURF[turf];
    const indoor = /cubierta|nave|panor/i.test(caption);
    const sky = indoor ? '#2b3550' : ['#bcd3ea', '#cfe0ee', '#f0d6b8'][i % 3];
    return `<div class="photo"><svg viewBox="0 0 160 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="160" height="120" fill="${sky}"/>
      ${indoor ? '<g fill="rgba(255,255,255,.5)"><rect x="18" y="10" width="30" height="3" rx="1.5"/><rect x="65" y="10" width="30" height="3" rx="1.5"/><rect x="112" y="10" width="30" height="3" rx="1.5"/></g>' : ''}
      <rect y="50" width="160" height="70" fill="${d}"/>
      <rect x="30" y="38" width="100" height="20" fill="rgba(255,255,255,.16)" stroke="rgba(255,255,255,.55)" stroke-width="1"/>
      <polygon points="30,58 130,58 158,120 2,120" fill="${f}"/>
      <g stroke="rgba(255,255,255,.85)" stroke-width="1.2" fill="none">
        <line x1="30" y1="58" x2="2" y2="120"/><line x1="130" y1="58" x2="158" y2="120"/>
        <line x1="12" y1="98" x2="148" y2="98"/><line x1="80" y1="72" x2="80" y2="98"/>
      </g>
      <rect x="23" y="66" width="114" height="6" fill="rgba(255,255,255,.3)"/>
      <line x1="23" y1="72" x2="137" y2="72" stroke="#fff" stroke-width="1.6"/>
    </svg><span class="cap">${caption}</span></div>`;
  }

  function mapSvg() {
    return `<svg viewBox="0 0 600 500" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="600" height="500" fill="#e8edf3"/>
      <g fill="#dde9dd"><rect x="330" y="300" width="90" height="60" rx="10"/><rect x="60" y="120" width="70" height="90" rx="12"/><rect x="420" y="90" width="80" height="50" rx="10"/></g>
      <g stroke="#fff" stroke-linecap="round" fill="none">
        <path d="M -10 330 C 120 300, 200 280, 610 250" stroke-width="9"/>
        <path d="M 360 -10 C 380 120, 420 300, 470 510" stroke-width="8"/>
        <path d="M -10 160 C 150 170, 300 140, 610 120" stroke-width="6"/>
        <path d="M 120 -10 L 90 510" stroke-width="5"/>
        <g stroke-width="2.6" stroke-opacity=".9">
          <path d="M 0 420 L 600 390"/><path d="M 0 60 L 600 40"/><path d="M 210 0 L 200 500"/><path d="M 520 0 L 540 500"/>
          <path d="M 0 240 L 230 230"/><path d="M 300 330 L 600 470"/><path d="M 400 200 L 600 210"/>
        </g>
      </g>
      <path d="M 240 -20 C 200 80, 250 150, 262 230" stroke="#c9dbee" stroke-width="16" fill="none" stroke-linecap="round"/>
      <path d="M 292 -20 C 260 90, 320 160, 282 250 S 250 390, 310 520" stroke="#c4d8ee" stroke-width="30" fill="none" stroke-linecap="round"/>
      <g font-family="Archivo, sans-serif" font-size="12" font-weight="650" fill="#8a96aa" letter-spacing="1.5">
        <text x="160" y="300">TRIANA</text><text x="420" y="250">NERVIÓN</text><text x="150" y="110">CARTUJA</text><text x="320" y="455">BELLAVISTA</text><text x="18" y="350">ALJARAFE</text>
      </g>
    </svg>`;
  }

  /* ---------- Bloques compartidos ---------- */
  function seg(name, opts, value, cls = '') {
    return `<div class="seg ${cls}" data-seg="${name}" role="group"><span class="thumb"></span>${opts
      .map(([v, l]) => `<button type="button" data-val="${v}" aria-pressed="${v === value}">${l}</button>`)
      .join('')}</div>`;
  }

  function rainNotice(r, plan) {
    if (r >= 70 && plan.lluvia)
      return `<div class="notice notice-rain">${ic('cloud-rain')}<div><b>${r} % de lluvia prevista.</b> Este club cancela por lluvia: revisamos la previsión cada hora y, si sigue por encima del 70 %, cancelamos la reserva sin coste y os avisamos por email.</div></div>`;
    if (r >= 70)
      return `<div class="notice notice-warn">${ic('triangle-alert')}<div><b>${r} % de lluvia prevista.</b> Este club no cancela automáticamente por lluvia. Si llueve, tendrás que cancelar tú.</div></div>`;
    if (plan.lluvia)
      return `<div class="notice notice-quiet">${ic('cloud-sun')}<div>Lluvia prevista: ${r} %. Si sube del 70 %, cancelamos la reserva y os avisamos.</div></div>`;
    return `<div class="notice notice-quiet">${ic('cloud-sun')}<div>Lluvia prevista: ${r} %.</div></div>`;
  }

  function rainChart(d, sel) {
    const bars = SLOTS.map((t, s) => {
      const r = rainAt(d, s);
      return `<div class="bar ${r >= 70 ? 'hi' : ''} ${s === sel ? 'sel' : ''}" style="--p:${r};--i:${s}"><span>${r}</span></div>`;
    }).join('');
    return `<div class="rainchart" style="--n:${SLOTS.length}" role="img" aria-label="Probabilidad de lluvia por franja horaria">${bars}<div class="thr"><i>70 %</i></div></div>
      <div class="rainlabels" style="--n:${SLOTS.length}">${SLOTS.map((t) => `<span>${t}</span>`).join('')}</div>`;
  }

  function dayChips(c) {
    const plan = planOf(c.id);
    return `<div class="days" role="group" aria-label="Elige día">${DAYS.map((dd) => {
      const off = dd.i > plan.antelacion;
      const wet = dayMaxRain(dd.i) >= 70 && c.pistas.some((p) => p.exterior);
      return `<button type="button" class="day" data-action="day" data-d="${dd.i}" aria-pressed="${state.day === dd.i}" ${off ? 'disabled title="Fuera de la antelación que permite el club"' : ''}>
        <span class="w">${dd.i === 0 ? 'hoy' : dd.w}</span><span class="n">${dd.n}</span><span class="m">${dd.m}</span>
        <span class="rain-ic">${off ? ic('lock', 'ic-sm') : wet ? ic('cloud-rain') : ''}</span></button>`;
    }).join('')}</div>`;
  }

  function slotGrid(c, d, mode = 'book') {
    const pistas = publishedPistas(c);
    const hasExt = pistas.some((p) => p.exterior);
    let h = `<div class="slots-scroll"><div class="slots">`;
    h += `<div class="hd"></div>` + SLOTS.map((t) => `<div class="hd">${t}</div>`).join('');
    if (hasExt) {
      h += `<div class="wx-label">${ic('cloud-rain', 'ic-sm')} Lluvia en exteriores</div>`;
      h += SLOTS.map((_, s) => {
        const r = rainAt(d, s);
        return `<div class="wx ${r >= 70 ? 'hi' : ''}" style="--p:${r};--i:${s}"><span>${r}%</span><div class="bar"></div></div>`;
      }).join('');
    }
    pistas.forEach((p, pi) => {
      h += `<div class="pista"><div class="mini">${court({ turf: c.turf, tipo: p.tipo })}</div><div class="grow"><b>${p.nombre}</b><span>${ic(p.exterior ? 'sun' : 'house', 'ic-sm')}${p.exterior ? 'Exterior' : 'Cubierta'} · ${p.precioHora} €/h</span></div></div>`;
      SLOTS.forEach((t, s) => {
        const taken = state.mine.has(`${p.id}|${d}|${s}`);
        const mine = mode !== 'admin' && taken;
        const b = !mine && (busy(pi, d, s) || taken);
        const rainy = !b && !mine && p.exterior && rainAt(d, s) >= 70;
        const cls = mine ? 'mine' : b ? 'busy' : rainy ? 'rainy' : '';
        const label = mine ? `${ic('check', 'ic-sm')} ${mode === 'admin' ? 'Reservada' : 'Tuya'}` : b ? (mode === 'admin' ? 'Reservada' : 'Ocupada') : rainy ? `${ic('cloud-rain', 'ic-sm')} ${t}` : mode === 'admin' ? 'Libre' : t;
        if (mode === 'admin') {
          h += `<div class="slot ${cls}" style="cursor:default">${label}</div>`;
        } else {
          h += `<button type="button" class="slot ${cls}" ${b || mine ? 'disabled' : ''} data-action="slot" data-c="${c.id}" data-p="${p.id}" data-s="${s}" aria-label="${p.nombre}, ${t}${b ? ', ocupada' : ''}${rainy ? ', riesgo de lluvia' : ''}">${label}</button>`;
        }
      });
    });
    return h + `</div></div>`;
  }

  function legend(mode) {
    return `<div class="legend"><span><i></i>Libre</span><span><i class="busy"></i>${mode === 'admin' ? 'Reservada' : 'Ocupada'}</span><span><i class="rainy"></i>Lluvia ≥ 70 %</span>${mode === 'admin' ? '' : '<span><i class="mine"></i>Tuya</span>'}</div>`;
  }

  function stateChip(b) {
    if (b.estado === 'cancelada_lluvia') return `<span class="chip chip-rain">${ic('cloud-rain')}Cancelada por lluvia</span>`;
    if (b.estado === 'cancelada') return `<span class="chip">${ic('x')}Cancelada</span>`;
    if (b.jugada) return `<span class="chip">${ic('check')}Jugada</span>`;
    return `<span class="chip chip-ok">${ic('check')}Confirmada</span>`;
  }

  /* ---------- Vistas ---------- */
  function vLogin() {
    const reg = state.loginMode === 'reg';
    return `<section class="login">
      <div class="login-art" ${own('Común · /login')}>
        <a class="brand" href="#/login"><span class="brand-mark" data-logo="light">LOGO</span><span>Padel<b>Cloud</b></span></a>
        <div class="login-court" data-action="replayBall" title="Otra vez">${court({ turf: 'blue', ball: true })}</div>
        <div class="login-copy">
          <h1 class="display">Reserva pista, juega a tu nivel y <em>que no te pille la lluvia</em>.</h1>
          <p>Los clubes de tu ciudad, sus pistas libres y los partidos que encajan contigo. Si va a llover en una pista exterior, cancelamos la reserva y os avisamos.</p>
        </div>
      </div>
      <div class="login-form-wrap">
        <form class="login-form ${reg ? 'reg' : ''}" data-form="login" ${own('P1 · POST /auth/login · POST /jugadores')}>
          ${seg('loginMode', [['login', 'Entrar'], ['reg', 'Crear cuenta']], state.loginMode)}
          <h2 class="h2 login-only">Hola de nuevo</h2>
          <h2 class="h2 reg-only">Crea tu cuenta de jugador</h2>
          <div class="field reg-only"><label for="f-nombre">Nombre</label><input class="input" id="f-nombre" placeholder="Lucía Marín" autocomplete="name"></div>
          <div class="field"><label for="f-email">Email</label><input class="input" id="f-email" type="email" value="${reg ? '' : state.acct === 'admin' ? 'carmen@guadalquivirpadel.example' : 'lucia.marin@example.com'}" placeholder="tu@email.com" autocomplete="email"></div>
          <div class="field"><label for="f-pass">Contraseña</label><input class="input" id="f-pass" type="password" value="${reg ? '' : 'mockup123'}" autocomplete="current-password"></div>
          <div class="reg-only" style="gap:12px">
            <div class="field" style="flex:1"><label for="f-nivel">Tu nivel</label><select class="select" id="f-nivel">${[1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5].map((n) => `<option ${n === 3 ? 'selected' : ''}>${n.toFixed(1)}</option>`).join('')}</select></div>
            <div class="field" style="flex:1"><label for="f-ciudad">Ciudad</label><select class="select" id="f-ciudad"><option>Sevilla</option><option>Málaga</option><option>Córdoba</option></select></div>
          </div>
          <div class="login-only acct-wrap">
            <span class="tiny muted">Cuentas de prueba</span>
            <div class="demo-accounts">
              <button type="button" class="acct" data-action="acct" data-val="jugador" aria-pressed="${state.acct === 'jugador'}">${av('me', 'av-sm')}<span><b>Lucía</b><span>Jugadora</span></span></button>
              <button type="button" class="acct" data-action="acct" data-val="admin" aria-pressed="${state.acct === 'admin'}">${av('carmen', 'av-sm')}<span><b>Carmen</b><span>Admin de club</span></span></button>
            </div>
          </div>
          <button type="submit" class="btn btn-court btn-block"><span class="lbl">${reg ? 'Crear cuenta' : 'Entrar'}</span></button>
          <p class="hint">Es un mockup: cualquier dato vale y nada se guarda.</p>
        </form>
      </div>
    </section>`;
  }

  function upcoming() {
    return state.bookings.filter((b) => b.day != null && b.estado === 'confirmada').sort((a, b) => a.day - b.day || a.slot - b.slot);
  }

  function nextCard(b) {
    const c = club(b.club);
    const p = pistaOf(c, b.pista);
    const plan = planOf(c.id);
    const r = rainAt(b.day, b.slot);
    const players = [...b.jugadores, null, null, null].slice(0, 4);
    return `<article class="card next" ${own('P3 · Reservas · GET /reservas?jugador=')}>
      <div class="next-top">
        <div class="score"><span class="d">${DAYS[b.day].n}</span><span class="m">${DAYS[b.day].m}</span></div>
        <div>
          <div class="display time num">${SLOTS[b.slot]}</div>
          <div class="h3" style="margin-top:8px">${c.nombre}</div>
          <div class="next-meta">${p.nombre} · ${p.tipo === 'cristal' ? 'Cristal' : 'Muro'} · ${p.exterior ? 'Exterior' : 'Cubierta'} · ${DAYS[b.day].w} hasta las ${slotEnd(b.slot)}</div>
          <div class="avs" style="margin-top:12px">${b.jugadores.map((k) => av(k, 'av-sm')).join('')}</div>
        </div>
        <div class="court-wrap">${court({ turf: c.turf, tipo: p.tipo, players })}</div>
      </div>
      ${p.exterior ? `<div class="next-weather" ${own('P3 · OpenWeather + job de lluvia')}>
        <div class="row" style="justify-content:space-between"><h3 class="h3">Lluvia prevista el ${DAYS[b.day].long}</h3>${r >= 70 ? `<span class="chip chip-rain">${ic('cloud-rain')}${r} % a tu hora</span>` : ''}</div>
        ${rainChart(b.day, b.slot)}
        <div style="margin-top:16px">${rainNotice(r, plan)}</div>
      </div>` : ''}
      <div class="next-actions" style="${p.exterior ? '' : 'padding-top:4px'}">
        <a class="btn btn-ghost btn-sm" href="#/reservas">Ver mis reservas</a>
        <a class="btn btn-quiet btn-sm" href="#/clubes/${c.id}">${ic('repeat', 'ic-sm')}Cambiar de pista u hora</a>
      </div>
    </article>`;
  }

  function vInicio() {
    const ups = upcoming();
    const next = ups[0];
    const fits = MATCHES.filter((m) => PEOPLE.me.nivel >= m.nivel[0] - 0.25 && PEOPLE.me.nivel <= m.nivel[1] + 0.25);
    return `<header class="page-head">
        <div><h1 class="display h1">Buenas tardes, Lucía</h1>
        <p>Tienes ${ups.length === 1 ? '1 reserva próxima' : `${ups.length} reservas próximas`} y ${fits.length} partidos abiertos a tu nivel esta semana.</p></div>
        <div class="actions"><a class="btn btn-court" href="#/clubes">${ic('calendar-plus')}Reservar pista</a><a class="btn btn-ghost" href="#/partidos">Buscar partido</a></div>
      </header>
      <div class="home-grid">
        <div>${next ? nextCard(next) : `<div class="card empty-state">${ic('calendar-days')}<p>No tienes reservas próximas.</p><a class="btn btn-court" style="margin-top:14px" href="#/clubes">Reservar pista</a></div>`}</div>
        <div style="display:flex;flex-direction:column;gap:22px">
          <section class="card" ${own('P4 · GET /partidos?abiertos=true&nivel=')}>
            <div class="section-head pad" style="padding-bottom:0;margin-bottom:6px"><h2 class="h2">A tu nivel</h2><a href="#/partidos">Ver todos ${ic('chevron-right', 'ic-sm')}</a></div>
            <div class="list stagger">${fits.slice(0, 3).map((m, i) => {
              const c = club(m.club);
              const free = [...m.a, ...m.b].filter((x) => !x).length;
              return `<a class="li" href="#/partidos" style="--i:${i}"><div class="avs">${[...m.a, ...m.b].filter(Boolean).map((k) => av(k, 'av-sm')).join('')}</div>
                <div class="grow"><div class="t">${DAYS[m.day].w} ${DAYS[m.day].n} · ${SLOTS[m.slot]}</div><div class="s">${c.nombre} · nivel ${m.nivel[0] === m.nivel[1] ? m.nivel[0].toFixed(1) : `${m.nivel[0].toFixed(1)}–${m.nivel[1].toFixed(1)}`}</div></div>
                <span class="chip chip-ball">${free} ${free === 1 ? 'plaza' : 'plazas'}</span></a>`;
            }).join('')}</div>
          </section>
          <a class="card rank-me" href="#/ranking" ${own('P4 · Ranking (Lambda)')}>
            <div class="display pos num"><small>#</small>42</div>
            <div class="grow"><div class="h3">Sevilla · 3ª categoría</div><div class="small muted" style="margin-top:2px">ELO <b class="num" style="color:var(--ink)">1482</b> · <span class="delta-up">${ic('arrow-up', 'ic-sm')}18</span> este mes</div></div>
            ${ic('chevron-right', 'muted')}
          </a>
          <section class="card feed" ${own('P1 · emails con SendGrid')}>
            <div class="section-head pad" style="padding-bottom:0;margin-bottom:6px"><h2 class="h2">Avisos</h2></div>
            <div class="list">
              <div class="li"><span class="fi rain">${ic('cloud-rain')}</span><div class="grow"><div class="t">Reserva del 24 nov cancelada por lluvia</div><div class="s">84 % de lluvia en Guadalquivir. No se te cobró y te avisamos por email.</div></div><time>hace 5 d</time></div>
              <div class="li"><span class="fi court">${ic('user-plus')}</span><div class="grow"><div class="t">Marta te ha añadido a una reserva</div><div class="s">Lun 30 nov · 16:30 · Pista 2</div></div><time>hace 2 h</time></div>
              <div class="li"><span class="fi ok">${ic('trophy')}</span><div class="grow"><div class="t">Ganaste 6-4 6-3 en La Cartuja</div><div class="s">Tu ELO sube 14 puntos.</div></div><time>21 nov</time></div>
            </div>
          </section>
        </div>
      </div>`;
  }

  function vClubes() {
    const list = CLUBS.slice().sort((a, b) => planOf(b.id).destacado - planOf(a.id).destacado || distKm(a) - distKm(b));
    return `<header class="page-head">
        <div><h1 class="display h1">Clubes cerca de ti</h1><p>Ordenados por distancia desde Triana. Los clubes con plan Premium aparecen primero.</p></div>
        <div class="search">${ic('search')}<input class="input" placeholder="Busca por club o barrio" aria-label="Buscar club"></div>
      </header>
      <div class="clubs-layout">
        <div class="clubs-list stagger" ${own('P2 · GET /clubes?cerca=lat,lng')}>${list.map((c, i) => {
          const plan = planOf(c.id);
          const ps = publishedPistas(c);
          const ext = ps.filter((p) => p.exterior).length;
          return `<a class="card club-row ${plan.destacado ? 'top' : ''}" href="#/clubes/${c.id}" data-club="${c.id}" style="--i:${i}">
            <div class="thumb">${court({ turf: c.turf, tipo: ps[0].tipo })}</div>
            <div class="grow"><h3 class="h3">${c.nombre}${plan.destacado ? `<span class="chip chip-ball">${ic('star')}Destacado</span>` : ''}</h3>
              <div class="small muted">${c.barrio} · ${c.dist}</div>
              <div class="meta"><span class="chip">${ps.length} pistas</span><span class="chip">${ext ? `${ext} exteriores` : 'Todas cubiertas'}</span>${plan.lluvia && ext ? `<span class="chip chip-rain">${ic('cloud-rain')}Cancela por lluvia</span>` : ''}</div>
            </div>
            <div class="price"><span class="tiny muted">desde</span><b class="num">${c.desde} €/h</b></div>
          </a>`;
        }).join('')}</div>
        <div class="map" ${own('P2 · geocoding con Google Maps')}>
          ${mapSvg()}
          <span class="me-dot" style="left:47%;top:58%" title="Tú"></span>
          ${list.map((c, i) => `<a class="pin ${planOf(c.id).destacado ? 'top' : ''}" href="#/clubes/${c.id}" data-club="${c.id}" style="left:${c.pos.x}%;top:${c.pos.y}%" aria-label="${c.nombre}"><span class="b"><i>${i + 1}</i>${c.nombre.replace(/^(Club Pádel|Pádel) /, '').split(' ').slice(0, 2).join(' ')}</span></a>`).join('')}
          <div class="map-legend"><span><i></i>Club</span><span><i class="y"></i>Destacado</span></div>
        </div>
      </div>`;
  }

  function vClub(id) {
    const c = club(id);
    if (!c) return vClubes();
    const plan = planOf(id);
    if (state.day > plan.antelacion) state.day = plan.antelacion;
    const ps = publishedPistas(c);
    const ext = ps.filter((p) => p.exterior).length;
    const fotos = visibleFotos(c);
    return `<a class="back" href="#/clubes">${ic('chevron-left', 'ic-sm')}Clubes</a>
      <section class="club-hero" ${own('P2 · GET /clubes/{id}')}>
        <div>
          <h1 class="display h1">${c.nombre}</h1>
          <p class="muted" style="margin-top:10px">${c.direccion} · ${c.horario || '08:00 – 23:00'}</p>
          <div class="facts">
            <span class="chip">${ic('layout-grid')}${ps.length} pistas</span>
            <span class="chip">${ic('sun')}${ext} exteriores</span>
            <span class="chip">${ic('house')}${ps.length - ext} cubiertas</span>
            ${plan.lluvia && ext ? `<span class="chip chip-rain">${ic('cloud-rain')}Si llueve, cancelamos y te avisamos</span>` : ''}
            ${plan.destacado ? `<span class="chip chip-ball">${ic('star')}Destacado</span>` : ''}
          </div>
        </div>
        <div class="court-wrap">${court({ turf: c.turf, tipo: ps[0].tipo })}</div>
      </section>
      <div class="photos" ${own('P2 · fotos en S3')}>${fotos.slice(0, 4).map((f, i) => photoArt(i, c.turf, f)).join('')}</div>

      <section class="card pad section" ${own('P3 · Reservas · POST /reservas')}>
        <div class="section-head" style="flex-wrap:wrap"><h2 class="h2">Reservar pista</h2>${legend()}</div>
        ${dayChips(c)}
        <p class="small muted" style="margin:4px 0 18px">Este club deja reservar con hasta ${plan.antelacion} días de antelación. Partidos de 90 minutos.</p>
        ${slotGrid(c, state.day)}
      </section>`;
  }

  function bookingRow(b, i) {
    const c = club(b.club);
    const p = pistaOf(c, b.pista);
    const up = b.day != null;
    const cancelled = b.estado !== 'confirmada';
    const d = up ? DAYS[b.day].n : b.pastD;
    const m = up ? DAYS[b.day].m : b.pastM;
    const time = up ? `${DAYS[b.day].w} · ${SLOTS[b.slot]} – ${slotEnd(b.slot)}` : `${b.time} – ${slotEnd(SLOTS.indexOf(b.time))}`;
    const price = p.precioHora * 1.5;
    const holdLbl = `${ic('x', 'ic-sm')}Mantén para cancelar`;
    let side = `<span class="small muted num">${eur(price)}</span>`;
    if (up && !cancelled) side = `<button type="button" class="btn btn-danger btn-sm hold" data-hold="${b.id}" aria-label="Mantén pulsado para cancelar la reserva"><span class="lbl">${holdLbl}</span><span class="hold-fill"><span class="lbl">${holdLbl}</span></span></button><span class="tiny muted num">${eur(price)} · ${eur(price / 4)} por jugador</span>`;
    if (b.estado === 'cancelada_lluvia') side = `<span class="small muted">No se cobró</span>`;
    if (b.estado === 'cancelada') side = `<span class="small muted">Cancelada por ti</span>`;
    return `<article class="card booking ${cancelled ? 'cancelled' : ''}" style="--i:${i}" data-bk="${b.id}">
      <div class="score ${!up && !cancelled ? 'past' : ''}"><span class="d">${d}</span><span class="m">${m}</span></div>
      <div class="info">
        <h3 class="h3"><span class="t">${c.nombre}</span>${stateChip(b)}</h3>
        <div class="sub num">${time} · ${p.nombre} · ${p.exterior ? 'Exterior' : 'Cubierta'}</div>
        <div class="extra"><div class="avs">${b.jugadores.map((k) => av(k, 'av-sm')).join('')}</div><span class="small muted">${b.jugadores.map(firstName).join(', ')}</span></div>
        ${b.estado === 'cancelada_lluvia' ? `<div class="notice notice-rain" style="margin-top:12px;padding:10px 12px;font-size:13.5px">${ic('cloud-rain', 'ic-sm')}<div>Cancelada automáticamente: ${b.lluvia} % de lluvia prevista. Os avisamos a los ${b.jugadores.length} por email.</div></div>` : ''}
      </div>
      <div class="side">${side}</div>
    </article>`;
  }

  function vReservas() {
    const ups = upcoming();
    const past = state.bookings.filter((b) => b.day == null && b.estado === 'confirmada');
    const canc = state.bookings.filter((b) => b.estado !== 'confirmada');
    const lists = { proximas: ups, pasadas: past, canceladas: canc };
    const cur = lists[state.resTab];
    return `<header class="page-head"><div><h1 class="display h1">Mis reservas</h1><p>Para cancelar una reserva, mantén pulsado el botón. La reserva no se borra: queda en Canceladas.</p></div>
        <div class="actions"><a class="btn btn-court" href="#/clubes">${ic('calendar-plus')}Nueva reserva</a></div></header>
      <div style="margin-bottom:18px">${seg('resTab', [['proximas', `Próximas · ${ups.length}`], ['pasadas', `Pasadas · ${past.length}`], ['canceladas', `Canceladas · ${canc.length}`]], state.resTab)}</div>
      <div class="booking-list stagger" ${own('P3 · GET /reservas · PUT estado=cancelada')}>
        ${cur.length ? cur.map(bookingRow).join('') : `<div class="card empty-state">${ic('calendar-days')}<p>No hay reservas aquí.</p></div>`}
      </div>`;
  }

  function matchCard(m, i) {
    const c = club(m.club);
    const p = pistaOf(c, m.pista);
    const plan = planOf(c.id);
    const joined = state.joined.has(m.id);
    const a = [...m.a];
    const b = [...m.b];
    if (joined) {
      const ai = a.indexOf(null);
      if (ai >= 0) a[ai] = 'me';
      else b[b.indexOf(null)] = 'me';
    }
    const free = [...a, ...b].filter((x) => !x).length;
    const fits = PEOPLE.me.nivel >= m.nivel[0] - 0.25 && PEOPLE.me.nivel <= m.nivel[1] + 0.25;
    const nivel = m.nivel[0] === m.nivel[1] ? m.nivel[0].toFixed(1) : `${m.nivel[0].toFixed(1)} – ${m.nivel[1].toFixed(1)}`;
    const slot = (k) =>
      k
        ? `<div class="p ${k === 'me' && state.justJoined === m.id ? 'joined' : ''}">${av(k, 'av-sm')}${firstName(k)}${k !== 'me' ? ` <span style="opacity:.7">${person(k).nivel.toFixed(1)}</span>` : ''}</div>`
        : `<div class="p free"><span class="av av-sm">${ic('plus', 'ic-sm')}</span>Libre</div>`;
    let fit = `<span class="fit">${ic('info', 'ic-sm')}Este club no empareja por nivel</span>`;
    if (plan.matchmaking) fit = fits ? `<span class="fit good">${ic('sparkles', 'ic-sm')}Encaja con tu nivel</span>` : `<span class="fit">${ic('arrow-up', 'ic-sm')}Por encima de tu nivel</span>`;
    const btn = joined
      ? `<button type="button" class="btn btn-ghost btn-sm" disabled>${ic('check', 'ic-sm')}Estás dentro</button>`
      : free === 0
        ? `<button type="button" class="btn btn-ghost btn-sm" disabled>Completo</button>`
        : `<button type="button" class="btn btn-ball btn-sm" data-action="join" data-m="${m.id}"><span class="lbl">Unirme</span></button>`;
    return `<article class="card match" style="--i:${i}">
      <div class="match-top">
        <div class="score"><span class="d">${DAYS[m.day].n}</span><span class="m">${DAYS[m.day].m}</span></div>
        <div class="grow"><div class="h3">${DAYS[m.day].w} · ${SLOTS[m.slot]}</div><div class="small muted">${c.nombre} · ${p.nombre}</div></div>
        <span class="chip chip-court">Nivel ${nivel}</span>
      </div>
      <div class="match-court ${c.turf === 'blue' ? '' : c.turf}">
        <div class="side">${a.map(slot).join('')}</div><div class="net"></div><div class="side">${b.map(slot).join('')}</div>
      </div>
      <div class="match-foot">${fit}<div class="row"><span class="small muted num">${eur((p.precioHora * 1.5) / 4)}</span>${btn}</div></div>
    </article>`;
  }

  function vPartidos() {
    const list = state.matchFilter === 'nivel' ? MATCHES.filter((m) => PEOPLE.me.nivel >= m.nivel[0] - 0.25 && PEOPLE.me.nivel <= m.nivel[1] + 0.25) : MATCHES;
    const pct = (v) => ((v - 1) / 6) * 100;
    const html = `<header class="page-head"><div><h1 class="display h1">Partidos abiertos</h1><p>Únete a un partido al que le falta gente o abre uno con tu reserva.</p></div>
        <div class="actions"><a class="btn btn-ghost" href="#/torneos">${ic('trophy')}Torneos</a><button type="button" class="btn btn-court" data-action="newMatch">${ic('plus')}Abrir partido</button></div></header>
      <section class="card pad" style="margin-bottom:22px" ${own('P4 · matchmaking por nivel (SPACE)')}>
        <div class="row wrap" style="justify-content:space-between;gap:16px">
          <div><div class="h3">Tu nivel: 3.5</div><div class="small muted">Te enseñamos partidos entre 3.0 y 4.0</div></div>
          ${seg('matchFilter', [['nivel', 'A mi nivel'], ['todos', 'Todos']], state.matchFilter)}
        </div>
        <div class="level-ruler" aria-hidden="true">
          <div class="track"></div>
          <div class="range" style="left:${pct(3)}%;width:${pct(4) - pct(3)}%"></div>
          <div class="marker" style="left:${pct(3.5)}%"></div>
          <div class="ticks">${[1, 2, 3, 4, 5, 6, 7].map((n) => `<span>${n}</span>`).join('')}</div>
        </div>
      </section>
      <div class="matches stagger" ${own('P4 · GET /partidos?abiertos=true · PUT /partidos/{id}')}>${list.map(matchCard).join('')}</div>`;
    state.justJoined = null;
    return html;
  }

  function sagaStep([what, st]) {
    const map = {
      ok: ['check', 'Reservada', ''],
      run: ['loader', 'Reservando…', 'run'],
      wait: ['clock', 'En cola', 'wait'],
      undo: ['undo-2', 'Liberada', 'undo'],
      fail: ['x', 'Sin pista', 'undo'],
    };
    const [i, l, cls] = map[st];
    return `<div class="saga-step ${cls}"><span class="st">${st === 'run' ? '<span class="spin" style="width:12px;height:12px;border-width:1.6px"></span>' : ic(i)}</span><span class="what">${what}</span><span class="small ${st === 'fail' ? '' : 'muted'}" style="${st === 'fail' ? 'color:var(--bad);font-weight:600' : ''}">${l}</span></div>`;
  }

  function bracket(rounds) {
    const names = ['Cuartos', 'Semifinales', 'Final'];
    const won = (x, y) => x.reduce((acc, v, i) => acc + (v != null && y[i] != null && v > y[i] ? 1 : 0), 0);
    return `<div class="bracket">${rounds.map((r, ri) => `<div class="round"><h4>${names[ri]}</h4>${r.map(([pa, pb]) => {
      const done = pa[1][0] != null;
      const aw = done && won(pa[1], pb[1]) > won(pb[1], pa[1]);
      const sets = (s) => `<span class="sets">${s[0] == null ? '<b>—</b>' : s.map((v) => `<b>${v}</b>`).join('')}</span>`;
      return `<div class="bm ${ri === rounds.length - 1 ? 'final' : ''}"><div class="pr ${done && aw ? 'w' : ''}"><span>${pa[0]}</span>${sets(pa[1])}</div><div class="pr ${done && !aw ? 'w' : ''}"><span>${pb[0]}</span>${sets(pb[1])}</div></div>`;
    }).join('')}</div>`).join('')}</div>`;
  }

  function vTorneos() {
    const admin = state.role === 'admin';
    const L = limits();
    const t = TOURNAMENTS.find((x) => x.id === state.torneo) || TOURNAMENTS[0];
    const c = club(t.club);
    const chip = { confirmado: `<span class="chip chip-ok">${ic('check')}Confirmado</span>`, pendiente: `<span class="chip chip-court">${ic('loader')}Reservando pistas</span>`, rechazado: `<span class="chip chip-bad">${ic('x')}Rechazado</span>` };
    let adminBar = '';
    if (admin) {
      adminBar = L.torneos === 0
        ? `<div class="lock" style="margin-bottom:22px">${ic('lock')}<div>Tu plan Básico no incluye torneos. <a href="#/club/suscripcion">Ver planes</a></div></div>`
        : `<div class="notice notice-quiet" style="margin-bottom:22px">${ic('trophy')}<div>${L.torneos === Infinity ? '<b>Torneos ilimitados</b> con Premium.' : `Llevas <b>1 de ${L.torneos}</b> torneos este mes.`} Al crear uno reservamos las pistas de todos sus partidos; si alguna no se puede reservar, liberamos las demás y el torneo queda rechazado.</div></div>`;
    }
    let detail = '';
    if (t.estado === 'confirmado') {
      detail = `<div class="section-head" style="margin-top:6px"><h3 class="h3">Cuadro</h3><span class="small muted">Ganadores en negrita</span></div>${bracket(t.bracket)}`;
    } else if (t.estado === 'pendiente') {
      const done = t.saga.filter((s) => s[1] === 'ok').length;
      detail = `<div class="row" style="justify-content:space-between;margin-bottom:8px"><span class="h3">Reservando las pistas de los partidos</span><span class="small muted num">${done} de ${t.saga.length}</span></div>
        <div class="progress"><i style="--v:${done / t.saga.length}"></i></div>
        <div class="saga" style="margin-top:10px">${t.saga.map(sagaStep).join('')}</div>`;
    } else {
      detail = `<div class="notice notice-bad">${ic('triangle-alert')}<div><b>No se pudo reservar pista para Cuartos 4.</b> Liberamos las 3 pistas que ya estaban reservadas y el torneo no sigue adelante. Las parejas inscritas han recibido un aviso.</div></div>
        <div class="saga" style="margin-top:12px">${t.saga.map(sagaStep).join('')}</div>`;
    }
    return `<header class="page-head"><div><h1 class="display h1">Torneos</h1><p>${admin ? 'Organiza torneos en tu club. Las pistas de todos los partidos se reservan de una vez.' : 'Torneos de los clubes de Sevilla. Inscríbete con tu pareja.'}</p></div>
        <div class="actions">${admin ? `<button type="button" class="btn btn-court" data-action="newTorneo" ${L.torneos === 0 ? 'disabled' : ''}>${ic('plus')}Crear torneo</button>` : `<a class="btn btn-ghost" href="#/partidos">${ic('swords')}Partidos abiertos</a>`}</div></header>
      ${adminBar}
      <div class="tor-layout" ${own('P4 · /torneos · saga con DELETE /reservas')}>
        <div class="card list" style="overflow:hidden">${TOURNAMENTS.map((x) => `<button type="button" class="tor-item" data-action="torneo" data-t="${x.id}" aria-pressed="${x.id === t.id}">
          <span class="t">${x.nombre}</span><span class="small muted">${club(x.club).nombre} · ${x.fechas}</span><span>${chip[x.estado]}</span></button>`).join('')}</div>
        <section class="card pad">
          <div class="row wrap" style="justify-content:space-between;gap:12px;margin-bottom:18px">
            <div><h2 class="h2">${t.nombre}</h2><div class="small muted" style="margin-top:4px">${c.nombre} · ${t.fechas}</div></div>
            <div class="row wrap"><span class="chip">${t.categoria}</span><span class="chip num">${t.inscritos}/${t.plazas} parejas</span>${chip[t.estado]}</div>
          </div>
          ${detail}
          ${!admin && t.estado === 'confirmado' ? `<div class="divider"></div><div class="row wrap" style="justify-content:space-between"><span class="small muted">Inscripciones cerradas: cuadro completo.</span><button type="button" class="btn btn-ghost btn-sm" disabled>Inscribirme con pareja</button></div>` : ''}
        </section>
      </div>`;
  }

  function vRanking() {
    const clubs = CLUBS.map((c) => ({ c, ok: planOf(c.id).rankingClub }));
    const sel = state.rankClub && clubs.find((x) => x.c.id === state.rankClub && x.ok) ? club(state.rankClub) : null;
    let rows = RANKING.map((r, i) => [i + 1, ...r]);
    let near = [...RANK_NEAR.slice(0, 1), RANK_ME, ...RANK_NEAR.slice(1)];
    if (sel) {
      rows = RANKING.filter((r) => r[1] === sel.nombre).map((r, i) => [i + 1, ...r]);
      near = near.filter((r) => r[2] === sel.nombre).map((r, i) => [rows.length + 3 + i, ...r.slice(1)]);
    }
    const tr = (r, me) => `<tr class="${me ? 'me' : ''}"><td class="pos num">${r[0]}</td><td><div class="who">${me ? av('me', 'av-sm') : `<span class="av av-sm" style="--c:${['#0f6f7a', '#7a3fb0', '#b4532f', '#1f7a52', '#12318f', '#a1366b'][r[0] % 6]}">${r[1].split(' ').map((w) => w[0]).join('')}</span>`}<div>${r[1]}${me ? ' (tú)' : ''}<small>${r[2]}</small></div></div></td>
      <td class="num">${r[3].toFixed(1)}</td><td class="r num">${r[4]}</td><td class="elo num">${r[5]}</td>
      <td class="r">${r[6] > 0 ? `<span class="delta-up">${ic('arrow-up', 'ic-sm')}${r[6]}</span>` : r[6] < 0 ? `<span class="delta-down">${ic('arrow-down', 'ic-sm')}${-r[6]}</span>` : '<span class="muted">=</span>'}</td></tr>`;
    return `<header class="page-head"><div><h1 class="display h1">Ranking</h1><p>ELO de los jugadores de ${sel ? sel.nombre : 'Sevilla'}. Se actualiza cada vez que se registra un resultado.</p></div></header>
      <div class="filters">
        <select class="select" style="width:auto" aria-label="Ciudad"><option>Sevilla</option><option>Málaga</option><option>Córdoba</option></select>
        ${seg('rankCat', ['1ª', '2ª', '3ª', '4ª', '5ª'].map((x) => [x, x]), state.rankCat)}
        <select class="select" style="width:auto" data-change="rankClub" aria-label="Club">
          <option value="">Todos los clubes</option>
          ${clubs.map(({ c, ok }) => `<option value="${c.id}" ${ok ? '' : 'disabled'} ${state.rankClub === c.id && ok ? 'selected' : ''}>${c.nombre}${ok ? '' : ' · solo Premium'}</option>`).join('')}
        </select>
      </div>
      <p class="tiny muted" style="margin:-6px 0 16px">${ic('lock', 'ic-sm')} El ranking propio de un club solo está en los clubes con plan Premium.</p>
      <div class="card table-wrap" ${own('P4 · GET /ranking?ciudad=&categoria=&club= (Lambda)')}>
        <table class="rank"><thead><tr><th>Pos.</th><th>Jugador</th><th>Nivel</th><th class="r">Partidos</th><th class="r">ELO</th><th class="r">Este mes</th></tr></thead>
        <tbody>${rows.map((r) => tr(r, false)).join('')}${near.length ? `<tr class="gap"><td colspan="6">···</td></tr>${near.map((r) => tr(r, r[1] === 'Lucía Marín')).join('')}` : ''}</tbody></table>
      </div>`;
  }

  function eloChart(vals) {
    const W = 560, H = 190, px = 34, top = 20, bottom = 26;
    const min = Math.min(...vals) - 12, max = Math.max(...vals) + 12;
    const x = (i) => px + (i * (W - px - 14)) / (vals.length - 1);
    const y = (v) => top + (1 - (v - min) / (max - min)) * (H - top - bottom);
    const d = vals.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(' ');
    const area = `${d} L${x(vals.length - 1).toFixed(1)} ${H - bottom} L${x(0)} ${H - bottom} Z`;
    const ticks = [min + 12, (min + max) / 2, max - 12].map(Math.round);
    const months = ['sep', 'oct', 'nov'];
    return `<svg class="elo-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Evolución del ELO en los últimos 12 partidos">
      <defs><linearGradient id="eloFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c44c4" stop-opacity=".16"/><stop offset="1" stop-color="#1c44c4" stop-opacity="0"/></linearGradient></defs>
      ${ticks.map((t) => `<line class="grid" x1="${px}" x2="${W - 8}" y1="${y(t)}" y2="${y(t)}"/><text x="0" y="${y(t) + 4}">${t}</text>`).join('')}
      ${months.map((m, i) => `<text x="${x(i * 4 + 1)}" y="${H - 6}">${m}</text>`).join('')}
      <path class="area" d="${area}"/>
      <path class="line" d="${d}" pathLength="1000"/>
      ${vals.map((v, i) => `<circle class="pt ${i === vals.length - 1 ? 'last' : ''}" cx="${x(i)}" cy="${y(v)}" r="${i === vals.length - 1 ? 6 : 3.4}"/>`).join('')}
    </svg>`;
  }

  function vPerfil() {
    const me = PEOPLE.me;
    const pct = ((me.nivel - 1) / 6) * 100;
    const days = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
    const fr = ['Mañana', 'Tarde', 'Noche'];
    const on = new Set(['0-2', '1-2', '3-2', '4-1', '5-0', '5-1', '6-0']);
    return `<header class="page-head">
        <div class="profile-head">${av('me', 'av-lg')}<div><h1 class="display h1">${me.nombre}</h1><p>Revés · Nivel ${me.nivel.toFixed(1)} · ${me.ciudad}</p></div></div>
      </header>
      <div class="profile-grid">
        <div style="display:flex;flex-direction:column;gap:22px">
          <section class="card pad" ${own('P1 · nivel y ELO del jugador')}>
            <div class="row" style="justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:10px">
              <div><div class="small muted">ELO</div><div class="display num" style="font-size:52px">1482</div></div>
              <div class="small"><span class="delta-up">${ic('arrow-up', 'ic-sm')}18</span> <span class="muted">en noviembre · 24 partidos</span></div>
            </div>
            <div style="margin-top:12px">${eloChart(ELO_HISTORY)}</div>
            <div class="divider"></div>
            <div class="h3">Nivel ${me.nivel.toFixed(1)}</div>
            <div class="small muted">Entre intermedio y avanzado. Sube con el ELO cuando ganas a parejas de más nivel.</div>
            <div class="level-ruler" aria-hidden="true"><div class="track"></div><div class="marker" style="left:${pct}%"></div><div class="ticks">${[1, 2, 3, 4, 5, 6, 7].map((n) => `<span>${n}</span>`).join('')}</div></div>
          </section>
          <section class="card pad" ${own('P1 · PUT /jugadores/{id}')}>
            <h2 class="h2" style="margin-bottom:16px">Tus datos</h2>
            <div class="field-grid">
              <div class="field"><label for="p-n">Nombre</label><input id="p-n" class="input" value="${me.nombre}"></div>
              <div class="field"><label for="p-e">Email</label><input id="p-e" class="input" type="email" value="${me.email}"></div>
              <div class="field"><label for="p-c">Ciudad</label><select id="p-c" class="select"><option>Sevilla</option><option>Málaga</option><option>Córdoba</option></select></div>
              <div class="field"><label>Posición</label>${seg('pos', [['drive', 'Drive'], ['reves', 'Revés'], ['indiferente', 'Me da igual']], me.posicion)}</div>
            </div>
            <div class="row" style="justify-content:flex-end;margin-top:18px"><button type="button" class="btn btn-court" data-action="saveProfile"><span class="lbl">Guardar cambios</span></button></div>
          </section>
        </div>
        <div style="display:flex;flex-direction:column;gap:22px">
          <section class="card pad">
            <h2 class="h2">Cuándo puedes jugar</h2><p class="small muted" style="margin:4px 0 16px">Lo usamos para proponerte partidos abiertos.</p>
            <div class="avail"><span></span>${days.map((d) => `<span class="h">${d}</span>`).join('')}
              ${fr.map((f, fi) => `<span class="r">${f}</span>${days.map((d, di) => `<button type="button" data-action="avail" aria-pressed="${on.has(`${di}-${fi}`)}" aria-label="${f} ${d}"></button>`).join('')}`).join('')}
            </div>
          </section>
          <section class="card pad" ${own('P1 · emails con SendGrid')}>
            <h2 class="h2" style="margin-bottom:4px">Avisos por email</h2>
            <div class="pref"><div><b>Cancelaciones por lluvia</b><span>Cuando un club cancela tu reserva por la previsión.</span></div><button type="button" class="switch" role="switch" aria-checked="true" data-action="toggle" aria-label="Cancelaciones por lluvia"></button></div>
            <div class="pref"><div><b>Te añaden a una reserva</b><span>Cuando otro jugador te incluye en su pista.</span></div><button type="button" class="switch" role="switch" aria-checked="true" data-action="toggle" aria-label="Te añaden a una reserva"></button></div>
            <div class="pref"><div><b>Partidos a tu nivel</b><span>Resumen semanal de partidos abiertos.</span></div><button type="button" class="switch" role="switch" aria-checked="false" data-action="toggle" aria-label="Partidos a tu nivel"></button></div>
          </section>
          <section class="card pad">
            <h2 class="h2">Eliminar cuenta</h2><p class="small muted" style="margin:4px 0 14px">Borra tu perfil y tu historial. No se puede deshacer.</p>
            <button type="button" class="btn btn-danger hold" data-hold="account" aria-label="Mantén pulsado para eliminar tu cuenta"><span class="lbl">${ic('trash-2', 'ic-sm')}Mantén para eliminar</span><span class="hold-fill"><span class="lbl">${ic('trash-2', 'ic-sm')}Mantén para eliminar</span></span></button>
          </section>
        </div>
      </div>`;
  }

  /* ---------- Vistas de admin de club ---------- */
  function usageRows() {
    const c = myClub();
    const L = limits();
    const P = PLANS[state.plan];
    const used = { pistas: c.pistas.length, fotos: c.fotos.length, reservas: { basico: 94, pro: 612, premium: 1240 }[state.plan] };
    const row = (lbl, sub, val, max, extra = '') => {
      const inf = max === Infinity;
      const shown = Math.min(val, max);
      const v = inf ? 0.16 : Math.min(1, val / max);
      const cls = inf ? '' : v >= 1 ? 'full' : v >= 0.85 ? 'near' : '';
      return `<div class="usage-row"><div class="lbl"><b>${lbl}</b><span>${extra || sub}</span></div><div class="meter ${cls}"><i style="--v:${v}"></i></div><div class="val num">${num(shown)} <small>/ ${inf ? 'sin límite' : num(max)}</small></div></div>`;
    };
    return [
      row('Pistas publicadas', 'Las que ven los jugadores', used.pistas, L.pistas, used.pistas > L.pistas ? `<span style="color:var(--bad)">${used.pistas - L.pistas} pistas sin publicar por el plan</span>` : ''),
      row('Fotos del club', 'Subidas a la ficha', used.fotos, L.fotos, used.fotos > L.fotos ? `<span style="color:var(--bad)">${used.fotos - L.fotos} fotos ocultas por el plan</span>` : ''),
      row('Reservas online', 'Se renueva el 1 de cada mes', used.reservas, L.reservas, used.reservas / L.reservas >= 0.85 && L.reservas !== Infinity ? `<span style="color:var(--warn)">Quedan ${L.reservas - used.reservas}. Al llegar al límite no se podrá reservar online.</span>` : ''),
      P.torneos === 0
        ? `<div class="usage-row"><div class="lbl"><b>Torneos</b><span>No incluidos en Básico</span></div><div class="meter"><i style="--v:0"></i></div><div class="val"><a href="#/club/suscripcion" class="small" style="color:var(--court);font-stretch:100%">Mejorar plan</a></div></div>`
        : row('Torneos', 'Se renueva el 1 de cada mes', 1, L.torneos),
    ].join('');
  }

  function vPanel() {
    const c = myClub();
    const P = PLANS[state.plan];
    const ext = publishedPistas(c).filter((p) => p.exterior).length;
    return `<header class="page-head">
        <div><h1 class="display h1">${c.nombre}</h1><p>${c.direccion} · ${publishedPistas(c).length} pistas publicadas</p></div>
        <div class="actions"><a class="btn btn-ghost" href="#/clubes/${c.id}">${ic('eye')}Ver ficha pública</a><a class="btn btn-court" href="#/club/suscripcion">${ic('credit-card')}Plan ${P.nombre}</a></div>
      </header>
      <div class="panel-grid">
        <div style="display:flex;flex-direction:column;gap:22px">
          <section class="card" ${own('P2 · límites del plan en SPACE')}>
            <div class="section-head pad" style="padding-bottom:0;margin-bottom:4px"><h2 class="h2">Uso del plan este mes</h2><a href="#/club/suscripcion">Plan ${P.nombre} ${ic('chevron-right', 'ic-sm')}</a></div>
            <div class="usage">${usageRows()}</div>
          </section>
          <section class="card pad" ${own('P3 · ocupación (GET /reservas)')}>
            <div class="section-head" style="flex-wrap:wrap"><h2 class="h2">Ocupación del ${DAYS[1].long}</h2>${legend('admin')}</div>
            ${slotGrid(c, 1, 'admin')}
          </section>
        </div>
        <div style="display:flex;flex-direction:column;gap:22px">
          <section class="card pad" ${own('P3 · job de lluvia (SPACE: cancelacionLluvia)')}>
            ${P.lluvia
              ? `<div class="row" style="gap:12px;align-items:flex-start"><span class="fi" style="width:40px;height:40px;border-radius:11px;display:grid;place-items:center;background:var(--rain-soft);color:var(--rain)">${ic('cloud-rain')}</span><div><h2 class="h2">Cancelación por lluvia activa</h2><p class="small muted" style="margin-top:6px">Revisamos la previsión cada hora para tus ${ext} pistas exteriores. Este mes: 3 reservas canceladas y 12 jugadores avisados por email.</p></div></div>
                 <div class="notice notice-rain" style="margin-top:14px">${ic('cloud-rain')}<div><b>Lunes 30, 16:30: 81 % de lluvia.</b> Hay 3 reservas en pistas exteriores por encima del 70 %. Si la previsión se mantiene, se cancelan solas y avisamos a sus jugadores.</div></div>`
              : `<h2 class="h2">Cancelación por lluvia</h2><p class="small muted" style="margin:6px 0 14px">Cuando la previsión supera el 70 %, cancelamos las reservas de pistas exteriores y avisamos a los jugadores.</p><div class="lock">${ic('lock')}<div>Incluida en Pro y Premium. <a href="#/club/suscripcion">Ver planes</a></div></div>`}
          </section>
          <section class="card feed" ${own('Eventos de RabbitMQ (P3)')}>
            <div class="section-head pad" style="padding-bottom:0;margin-bottom:6px"><h2 class="h2">Actividad</h2></div>
            <div class="list stagger">${FEED.map(([k, i, t, s, when], n) => `<div class="li" style="--i:${n}"><span class="fi ${k}">${ic(i)}</span><div class="grow"><div class="t">${t}</div><div class="s">${s}</div></div><time>${when}</time></div>`).join('')}</div>
          </section>
        </div>
      </div>`;
  }

  function vPistas() {
    const c = myClub();
    const L = limits();
    const P = PLANS[state.plan];
    const full = c.pistas.length >= L.pistas;
    const fotosFull = c.fotos.length >= L.fotos;
    return `<header class="page-head">
        <div><h1 class="display h1">Pistas y fotos</h1><p>Tienes ${Math.min(c.pistas.length, L.pistas)} de ${L.pistas === Infinity ? 'pistas ilimitadas' : `${L.pistas} pistas`} publicadas con el plan ${P.nombre}${state.addons.pistas && state.plan !== 'premium' ? ' y el Pack +2 pistas' : ''}.</p></div>
        <div class="actions"><button type="button" class="btn btn-court" data-action="newPista" ${full ? 'disabled' : ''}>${ic('plus')}Añadir pista</button></div>
      </header>
      <div class="pistas-grid stagger" ${own('P2 · /clubes/{id}/pistas (límite maxPistas)')}>
        ${c.pistas.map((p, i) => {
          const draft = i >= L.pistas;
          return `<article class="card pista-card ${draft ? 'draft' : ''}" style="--i:${i}">
            <div class="court-wrap">${court({ turf: c.turf, tipo: p.tipo })}<span class="chip ${p.exterior ? 'chip-ball' : 'chip-ink'}">${ic(p.exterior ? 'sun' : 'house')}${p.exterior ? 'Exterior' : 'Cubierta'}</span></div>
            <div class="body">
              <div class="row"><span class="h3">${p.nombre}</span><span class="num" style="font-weight:700">${p.precioHora} €/h</span></div>
              <span class="small muted">${p.tipo === 'cristal' ? 'Cristal' : 'Muro'}</span>
              <div class="row">${draft ? `<span class="chip chip-bad">${ic('eye-off')}Sin publicar · fuera del plan</span>` : `<span class="chip chip-ok">${ic('eye')}Publicada</span>`}<button type="button" class="btn btn-quiet btn-sm" data-action="editPista">${ic('pencil', 'ic-sm')}Editar</button></div>
            </div>
          </article>`;
        }).join('')}
        <button type="button" class="add-tile" data-action="newPista" ${full ? 'disabled' : ''} style="--i:${c.pistas.length}">
          ${full ? `${ic('lock')}Has llegado al límite de pistas<small>${state.plan === 'premium' ? '' : 'Mejora de plan o añade el Pack +2 pistas (9 €/mes)'}</small>` : `${ic('plus')}Añadir pista<small>${L.pistas === Infinity ? 'Sin límite en Premium' : `Te quedan ${L.pistas - c.pistas.length}`}</small>`}
        </button>
      </div>

      <section class="section" ${own('P2 · fotos con URL prefirmada de S3 (límite maxFotos)')}>
        <div class="section-head"><h2 class="h2">Fotos del club</h2><span class="small muted num">${Math.min(c.fotos.length, L.fotos)} de ${L.fotos} visibles</span></div>
        <div class="photos-admin">
          ${c.fotos.map((f, i) => `<div class="${i >= L.fotos ? 'hidden-by-plan' : ''}" style="position:relative">${photoArt(i, c.turf, i >= L.fotos ? `${f} · oculta` : f)}</div>`).join('')}
          <button type="button" class="add-tile" data-action="upload" ${fotosFull ? 'disabled' : ''}>${fotosFull ? `${ic('lock')}Límite de fotos<small>Tu plan permite ${L.fotos}</small>` : `${ic('image-plus')}Subir foto<small>JPG o PNG, hasta 5 MB</small>`}</button>
        </div>
      </section>`;
  }

  function vSuscripcion() {
    const order = ['basico', 'pro', 'premium'];
    const cur = state.plan;
    const yes = `<span class="yes">${ic('check')}<span class="sr" style="position:absolute;left:-9999px">Sí</span></span>`;
    const no = `<span class="no">${ic('minus')}<span class="sr" style="position:absolute;left:-9999px">No</span></span>`;
    const b = (v) => (v === true ? yes : v === false ? no : v);
    const groups = [
      ['Pistas y club', [
        ['Pistas publicadas', (p) => (p.pistas === Infinity ? 'Ilimitadas' : p.pistas)],
        ['Fotos del club', (p) => p.fotos],
        ['Destacado en «clubes cerca»', (p) => b(p.destacado)],
      ]],
      ['Reservas', [
        ['Reservas online al mes', (p) => (p.reservas === Infinity ? 'Ilimitadas' : num(p.reservas))],
        ['Antelación máxima', (p) => `${p.antelacion} días`],
        ['Cancelación por lluvia y aviso a los jugadores', (p) => b(p.lluvia)],
      ]],
      ['Competición', [
        ['Torneos al mes', (p) => (p.torneos === 0 ? no : p.torneos === Infinity ? 'Ilimitados' : p.torneos)],
        ['Partidos abiertos por nivel', (p) => b(p.matchmaking)],
        ['Ranking propio del club', (p) => b(p.rankingClub)],
      ]],
      ['Servicio', [
        ['Peticiones a la API por minuto', (p) => num(p.api)],
        ['Soporte', (p) => p.soporte],
        ['Disponibilidad mensual', (p) => p.sla],
      ]],
    ];
    const head = order.map((k) => {
      const p = PLANS[k];
      const isCur = k === cur;
      const up = order.indexOf(k) > order.indexOf(cur);
      const btn = isCur
        ? `<button type="button" class="btn btn-ghost btn-sm btn-block" disabled>Plan actual</button>`
        : `<button type="button" class="btn ${up ? 'btn-court' : 'btn-ghost'} btn-sm btn-block" data-action="setPlan" data-val="${k}"><span class="lbl">${up ? 'Mejorar a' : 'Cambiar a'} ${p.nombre}</span></button>`;
      return `<th class="${isCur ? 'cur' : ''}">${isCur ? `<span class="tag-cur">${ic('check', 'ic-sm')}Tu plan</span>` : '<div class="tag-gap"></div>'}<div class="pname">${p.nombre}</div><div class="price num">${p.precio} €<small>/mes</small></div><div class="for">${p.para}</div>${btn}</th>`;
    }).join('');
    const body = groups.map(([g, rows]) => `<tr class="grp"><td colspan="1">${g}</td>${order.map((k) => `<td class="${k === cur ? 'cur' : ''}"></td>`).join('')}</tr>` + rows.map(([lbl, f]) => `<tr><td>${lbl}</td>${order.map((k) => `<td class="${k === cur ? 'cur' : ''} num">${f(PLANS[k])}</td>`).join('')}</tr>`).join('')).join('');
    const premium = cur === 'premium';
    const total = PLANS[cur].precio + (!premium && state.addons.pistas ? 9 : 0) + (!premium && state.addons.reservas ? 15 : 0);
    const addon = (key, icon, name, price, desc) => `<article class="card addon">
        <span class="ai">${ic(icon)}</span>
        <div class="grow"><div class="h3">${name}</div><div class="small muted" style="margin-top:2px">${premium ? 'Premium ya lo incluye sin límite.' : desc}</div><div class="p num">${price} €<small>/mes</small></div></div>
        <button type="button" class="switch" role="switch" aria-checked="${!premium && state.addons[key]}" data-action="addon" data-val="${key}" ${premium ? 'disabled' : ''} aria-label="${name}"></button>
      </article>`;
    return `<header class="page-head"><div><h1 class="display h1">Suscripción</h1><p>Tu plan decide qué pueden hacer los jugadores en tu club: cuántas pistas publicas, con cuánta antelación reservan y si cancelamos por lluvia.</p></div></header>
      <section class="card plans" ${own('P2 · PUT /clubes/{id}/suscripcion → contrato en SPACE')}>
        <table class="plan-table"><thead><tr><th><span class="small muted">Precio mensual por club</span></th>${head}</tr></thead><tbody>${body}</tbody></table>
      </section>
      <section class="section" ${own('P2 · add-ons en SPACE')}>
        <div class="section-head"><h2 class="h2">Packs extra</h2><span class="small muted">Para Básico y Pro. Se suman al límite de tu plan.</span></div>
        <div class="addons">
          ${addon('pistas', 'layout-grid', 'Pack +2 pistas', 9, 'Publica 2 pistas más de las que permite tu plan.')}
          ${addon('reservas', 'calendar-plus', 'Pack +500 reservas', 15, '500 reservas online más cada mes.')}
        </div>
        <div class="notice notice-quiet" style="margin-top:16px">${ic('receipt')}<div><b class="num">Total: ${total} € al mes.</b> Subir de plan o añadir un pack se aplica al momento. Bajar de plan o quitar un pack, el mes siguiente.</div></div>
      </section>`;
  }

  /* ---------- Drawers ---------- */
  function playersHtml() {
    const ps = state.draft.players;
    return ps.map((k, i) => (k ? `<div class="player-slot ${i === state.draft.added ? 'pop' : ''}">${av(k, 'av-sm')}<span>${k === 'me' ? 'Tú' : person(k).nombre}</span></div>` : `<button type="button" class="player-slot empty" data-action="addPlayer">${ic('user-plus', 'ic-sm')}Añadir jugador</button>`)).join('');
  }

  function bookingDrawer(cid, pid, s) {
    const c = club(cid);
    const p = pistaOf(c, pid);
    const plan = planOf(cid);
    const d = state.day;
    const price = p.precioHora * 1.5;
    state.draft = { cid, pid, d, s, players: ['me', null, null, null], added: -1 };
    return `<div class="drawer-head"><h2 class="h2" id="drawer-title">Confirmar reserva</h2><button type="button" class="icon-btn" data-action="closeDrawer" aria-label="Cerrar">${ic('x')}</button></div>
      <div class="drawer-body">
        <div style="border-radius:12px;overflow:hidden">${court({ turf: c.turf, tipo: p.tipo })}</div>
        <div><h3 class="h3">${p.nombre}</h3><p class="small muted">${c.nombre} · ${p.tipo === 'cristal' ? 'Cristal' : 'Muro'} · ${p.exterior ? 'Exterior' : 'Cubierta'}</p></div>
        <dl class="kv num"><dt>Día</dt><dd>${DAYS[d].long}</dd><dt>Hora</dt><dd>${SLOTS[s]} – ${slotEnd(s)}</dd><dt>Precio</dt><dd>${eur(price)}<br><span class="tiny muted" style="font-weight:500">${eur(price / 4)} por jugador</span></dd></dl>
        ${p.exterior ? rainNotice(rainAt(d, s), plan) : `<div class="notice notice-quiet">${ic('umbrella')}<div>Pista cubierta: se juega aunque llueva.</div></div>`}
        <div><div class="section-head" style="margin-bottom:10px"><h3 class="h3">Jugadores</h3><span class="small muted" id="pcount">1 de 4</span></div><div class="players" id="players">${playersHtml()}</div></div>
      </div>
      <div class="drawer-foot">
        <button type="button" class="btn btn-court btn-block" data-action="confirmBooking"><span class="lbl">Confirmar · ${eur(price)}</span></button>
        <p class="tiny muted" style="text-align:center">Puedes cancelarla desde Mis reservas.</p>
      </div>`;
  }

  function simpleDrawer(title, body, cta, action) {
    return `<div class="drawer-head"><h2 class="h2" id="drawer-title">${title}</h2><button type="button" class="icon-btn" data-action="closeDrawer" aria-label="Cerrar">${ic('x')}</button></div>
      <div class="drawer-body">${body}</div>
      <div class="drawer-foot"><button type="button" class="btn btn-court btn-block" data-action="${action}"><span class="lbl">${cta}</span></button></div>`;
  }

  function newMatchDrawer() {
    const ups = upcoming();
    return simpleDrawer('Abrir partido', `
      <p class="small muted">Elige una de tus reservas. Los huecos libres quedan abiertos para jugadores del nivel que pidas.</p>
      <div style="display:flex;flex-direction:column;gap:8px">${ups.map((b, i) => {
        const c = club(b.club);
        const plan = planOf(c.id);
        return `<label class="player-slot" style="cursor:pointer"><input type="radio" name="res" ${i === 0 ? 'checked' : ''} style="accent-color:var(--court)"><span class="grow"><b style="display:block;font-weight:620">${DAYS[b.day].w} ${DAYS[b.day].n} · ${SLOTS[b.slot]}</b><span class="tiny muted">${c.nombre} · ${pistaOf(c, b.pista).nombre}${plan.matchmaking ? '' : ' · sin emparejamiento por nivel'}</span></span><span class="chip">${4 - b.jugadores.length} libres</span></label>`;
      }).join('')}</div>
      <div class="field"><label>Nivel que buscas</label>${seg('lvl', [['3.0', '3.0'], ['3.5', '3.5'], ['4.0', '4.0'], ['abierto', 'Cualquiera']], '3.5')}</div>`, 'Abrir partido', 'createMatch');
  }

  function newTorneoDrawer() {
    return simpleDrawer('Crear torneo', `
      <div class="field"><label for="t-n">Nombre</label><input id="t-n" class="input" value="Torneo de Reyes"></div>
      <div class="field-grid">
        <div class="field"><label for="t-c">Categoría</label><select id="t-c" class="select"><option>3ª categoría</option><option>2ª categoría</option><option>4ª categoría</option></select></div>
        <div class="field"><label for="t-f">Fechas</label><input id="t-f" class="input" value="9 – 10 ene"></div>
      </div>
      <div class="field"><label>Parejas</label>${seg('parejas', [['8', '8 parejas'], ['16', '16 parejas']], '8')}</div>
      <div class="notice notice-quiet">${ic('info')}<div>Reservaremos 7 pistas, una por partido. Si alguna no se puede reservar, liberamos las demás y el torneo queda rechazado.</div></div>`, 'Crear y reservar pistas', 'createTorneo');
  }

  function newPistaDrawer() {
    return simpleDrawer('Añadir pista', `
      <div style="border-radius:12px;overflow:hidden">${court({ turf: 'blue' })}</div>
      <div class="field"><label for="np-n">Nombre</label><input id="np-n" class="input" value="Pista ${myClub().pistas.length + 1}"></div>
      <div class="field-grid">
        <div class="field"><label>Tipo</label>${seg('tipo', [['cristal', 'Cristal'], ['muro', 'Muro']], 'cristal')}</div>
        <div class="field"><label for="np-p">Precio por hora</label><input id="np-p" class="input" value="16 €"></div>
      </div>
      <div class="pref"><div><b>Pista exterior</b><span>Si llueve, sus reservas se pueden cancelar automáticamente.</span></div><button type="button" class="switch" role="switch" aria-checked="true" data-action="toggle" aria-label="Pista exterior"></button></div>`, 'Publicar pista', 'createPista');
  }

  /* ---------- Shell: nav, drawer, toasts ---------- */
  const NAV = {
    jugador: [['inicio', 'house', 'Inicio'], ['clubes', 'map-pin', 'Clubes'], ['reservas', 'calendar-days', 'Mis reservas'], ['partidos', 'swords', 'Partidos'], ['torneos', 'trophy', 'Torneos'], ['ranking', 'list-ordered', 'Ranking'], ['perfil', 'user', 'Perfil']],
    admin: [['club', 'layout-dashboard', 'Panel del club'], ['club/pistas', 'layout-grid', 'Pistas y fotos'], ['torneos', 'trophy', 'Torneos'], ['club/suscripcion', 'credit-card', 'Suscripción'], ['ranking', 'list-ordered', 'Ranking']],
  };
  const TABS = {
    jugador: [['inicio', 'house', 'Inicio'], ['clubes', 'map-pin', 'Clubes'], ['reservas', 'calendar-days', 'Reservas'], ['partidos', 'swords', 'Partidos'], ['ranking', 'list-ordered', 'Ranking']],
    admin: [['club', 'layout-dashboard', 'Panel'], ['club/pistas', 'layout-grid', 'Pistas'], ['torneos', 'trophy', 'Torneos'], ['club/suscripcion', 'credit-card', 'Plan'], ['ranking', 'list-ordered', 'Ranking']],
  };
  let navRole = null;

  function currentKey(r, items) {
    let best = null;
    items.forEach(([k]) => {
      if ((r === k || r.startsWith(k + '/')) && (!best || k.length > best.length)) best = k;
    });
    if (!best && state.role === 'admin' && r.startsWith('clubes')) best = 'club';
    return best;
  }

  function buildNav() {
    navRole = state.role;
    $('#nav').innerHTML = `<span class="nav-thumb" style="opacity:0"></span>` + NAV[state.role].map(([k, i, l]) => `<a href="#/${k}" data-k="${k}">${ic(i)}<span>${l}</span><span class="dot"></span></a>`).join('');
    $('#tabbar').innerHTML = `<span class="tab-thumb"></span>` + TABS[state.role].map(([k, i, l]) => `<a href="#/${k}" data-k="${k}">${ic(i)}<span>${l}</span></a>`).join('');
    const admin = state.role === 'admin';
    $('#me').innerHTML = `${av(admin ? 'carmen' : 'me')}<div class="who"><b>${admin ? 'Carmen Vidal' : 'Lucía Marín'}</b><span>${admin ? 'Admin · Guadalquivir' : 'Jugadora · nivel 3.5'}</span></div><a class="logout" href="#/login" aria-label="Cerrar sesión">${ic('log-out')}</a>`;
    $('#mtop-me').innerHTML = av(admin ? 'carmen' : 'me', 'av-sm');
    $('#mtop-me').setAttribute('href', admin ? '#/club' : '#/perfil');
    $$('[data-brand]').forEach((a) => a.setAttribute('href', admin ? '#/club' : '#/inicio'));
  }

  function updateNav(r, instant) {
    const navKey = currentKey(r, NAV[state.role]);
    const thumb = $('.nav-thumb');
    let found = false;
    $$('#nav a').forEach((a) => {
      const on = a.dataset.k === navKey;
      a.toggleAttribute('aria-current', on);
      if (on) {
        a.setAttribute('aria-current', 'page');
        found = true;
        if (instant) thumb.style.transition = 'none';
        thumb.style.transform = `translateY(${a.offsetTop}px)`;
        thumb.style.opacity = 1;
        if (instant) { thumb.offsetWidth; thumb.style.transition = ''; }
      }
    });
    if (!found) thumb.style.opacity = 0;
    const tabKey = currentKey(r, TABS[state.role]);
    const tabs = $$('#tabbar a');
    const idx = tabs.findIndex((a) => a.dataset.k === tabKey);
    tabs.forEach((a, i) => (i === idx ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
    const tt = $('.tab-thumb');
    tt.style.opacity = idx < 0 ? 0 : 1;
    if (idx >= 0) tt.style.transform = `translateX(${idx * 100}%)`;
  }

  function placeSeg(segEl, instant) {
    const on = segEl.querySelector('button[aria-pressed="true"]');
    const t = segEl.querySelector('.thumb');
    if (!on || !t) return;
    if (instant) t.style.transition = 'none';
    t.style.width = on.offsetWidth + 'px';
    t.style.transform = `translateX(${on.offsetLeft}px)`;
    if (instant) { t.offsetWidth; t.style.transition = ''; }
  }

  let lastFocus = null;
  function openDrawer(html) {
    const d = $('#drawer');
    d.innerHTML = html;
    icons();
    $$('.seg', d).forEach((s) => placeSeg(s, true));
    d.classList.remove('closing');
    lastFocus = document.activeElement;
    requestAnimationFrame(() => {
      d.classList.add('open');
      $('#scrim').classList.add('open');
      $$('.seg', d).forEach((s) => placeSeg(s, true));
    });
    setTimeout(() => d.querySelector('.icon-btn')?.focus({ preventScroll: true }), 120);
  }
  function closeDrawer() {
    const d = $('#drawer');
    if (!d.classList.contains('open')) return;
    d.classList.remove('open');
    d.classList.add('closing');
    $('#scrim').classList.remove('open');
    setTimeout(() => d.classList.remove('closing'), 280);
    lastFocus?.focus?.({ preventScroll: true });
  }

  function toast(title, sub = '', icon = 'check', kind = '') {
    const host = $('#toaster');
    const el = document.createElement('div');
    el.className = 'toast';
    el.setAttribute('role', 'status');
    el.innerHTML = `<span class="tic ${kind}">${ic(icon)}</span><div class="grow"><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;
    host.prepend(el);
    icons();
    while (host.children.length > 3) host.lastElementChild.remove();
    requestAnimationFrame(() => requestAnimationFrame(() => (el.dataset.mounted = 'true')));
    setTimeout(() => {
      el.dataset.leaving = 'true';
      setTimeout(() => el.remove(), 220);
    }, 3800);
  }

  function morph(btn, html, then) {
    btn.classList.add('swapping');
    setTimeout(() => {
      btn.querySelector('.lbl').innerHTML = html;
      icons();
      btn.classList.remove('swapping');
      then && then();
    }, 170);
  }

  function syncDemo(instant) {
    $$('#demo [data-seg]').forEach((s) => {
      const v = s.dataset.seg === 'role' ? state.role : state.plan;
      $$('button', s).forEach((b) => b.setAttribute('aria-pressed', b.dataset.val === v));
      placeSeg(s, instant);
    });
  }

  /* Logo: versión azul para fondos claros y versión invertida (nube blanca) para fondos azules */
  const LOGO = { dark: 'assets/logo-mark.png', light: 'assets/logo-mark-light.png' };
  function applyLogo() {
    if (!state.logo) return;
    $$('[data-logo]').forEach((el) => {
      const src = LOGO[el.dataset.logo === 'light' ? 'light' : 'dark'];
      el.classList.add('has-img');
      el.innerHTML = `<img src="${src}" alt="">`;
    });
  }
  function loadLogo() {
    const img = new Image();
    img.onload = () => { state.logo = true; applyLogo(); };
    img.src = LOGO.dark;
  }

  /* ---------- Router ---------- */
  const route = () => location.hash.replace(/^#\/?/, '') || 'login';

  function resolve(r) {
    const [a, b] = r.split('/');
    if (a === 'login') return vLogin();
    if (a === 'inicio' && state.role === 'admin') return vPanel();
    switch (a) {
      case 'inicio': return vInicio();
      case 'clubes': return b ? vClub(b) : vClubes();
      case 'reservas': return vReservas();
      case 'partidos': return vPartidos();
      case 'torneos': return vTorneos();
      case 'ranking': return vRanking();
      case 'perfil': return vPerfil();
      case 'club': return b === 'pistas' ? vPistas() : b === 'suscripcion' ? vSuscripcion() : vPanel();
      default: return vInicio();
    }
  }

  function render() {
    const r = route();
    const changed = r !== state.prevRoute;
    const v = $('#view');
    document.body.classList.toggle('is-auth', r === 'login');
    v.classList.toggle('full', r === 'login');
    const y = window.scrollY;
    v.innerHTML = resolve(r);
    v.classList.toggle('calm', !changed);
    if (changed) {
      v.classList.remove('enter');
      void v.offsetWidth;
      v.classList.add('enter');
      window.scrollTo(0, 0);
    } else {
      window.scrollTo(0, y);
    }
    if (navRole !== state.role) buildNav();
    icons();
    applyLogo();
    updateNav(r, state.prevRoute === null || state.prevRoute === 'login');
    $$('#view .seg').forEach((s) => placeSeg(s, true));
    if (r === 'login' && changed) playBall(500);
    state.prevRoute = r;
  }

  function playBall(delay = 0) {
    if (reduceMotion) return;
    const svg = $('.login-court svg');
    if (!svg) return;
    const still = svg.querySelector('.ball');
    const g = svg.querySelector('.ball-anim');
    setTimeout(() => {
      still.style.display = 'none';
      g.style.display = '';
      g.querySelectorAll('animate, animateMotion').forEach((a) => a.beginElement());
      setTimeout(() => svg.querySelectorAll('.ripple animate').forEach((a) => a.beginElement()), 1110);
    }, delay);
  }

  /* ---------- Acciones ---------- */
  const SEG = {
    role: (v) => {
      state.role = v;
      const h = v === 'admin' ? '#/club' : '#/inicio';
      if (location.hash === h) render();
      else location.hash = h;
    },
    plan: (v) => {
      state.plan = v;
      render();
      toast(`Club en plan ${PLANS[v].nombre}`, 'La app se adapta a lo que incluye el plan.', 'layers');
    },
    loginMode: (v) => { state.loginMode = v; render(); },
    resTab: (v) => { state.resTab = v; render(); },
    matchFilter: (v) => { state.matchFilter = v; render(); },
    rankCat: (v) => { state.rankCat = v; },
  };

  const ACTIONS = {
    demo: (el) => {
      const open = $('#demo').classList.toggle('open');
      el.setAttribute('aria-expanded', open);
      if (open) syncDemo(true);
    },
    owners: (el) => {
      state.owners = !state.owners;
      el.setAttribute('aria-checked', state.owners);
      document.body.classList.toggle('owners', state.owners);
    },
    acct: (el) => {
      state.acct = el.dataset.val;
      $$('.acct').forEach((a) => a.setAttribute('aria-pressed', a === el));
      $('#f-email').value = state.acct === 'admin' ? 'carmen@guadalquivirpadel.example' : 'lucia.marin@example.com';
    },
    replayBall: () => {
      const svg = $('.login-court svg');
      if (!svg) return;
      playBall(0);
    },
    day: (el) => {
      state.day = Number(el.dataset.d);
      render();
    },
    slot: (el) => {
      $$('.slot.sel').forEach((s) => s.classList.remove('sel'));
      el.classList.add('sel');
      openDrawer(bookingDrawer(el.dataset.c, el.dataset.p, Number(el.dataset.s)));
    },
    addPlayer: () => {
      const pool = ['marta', 'pablo', 'sergio', 'ana', 'dani'].filter((k) => !state.draft.players.includes(k));
      const i = state.draft.players.indexOf(null);
      if (i < 0) return;
      state.draft.players[i] = pool[0];
      state.draft.added = i;
      $('#players').innerHTML = playersHtml();
      $('#pcount').textContent = `${state.draft.players.filter(Boolean).length} de 4`;
      icons();
    },
    confirmBooking: (el) => {
      if (el.classList.contains('busy')) return;
      el.classList.add('busy');
      morph(el, '<span class="spin"></span>Reservando…');
      setTimeout(() => {
        morph(el, `${ic('check')}Reservada`, () => {
          const { cid, pid, d, s, players } = state.draft;
          state.mine.add(`${pid}|${d}|${s}`);
          state.bookings.push({ id: 'n' + Date.now(), club: cid, pista: pid, day: d, slot: s, jugadores: players.filter(Boolean), estado: 'confirmada' });
          setTimeout(() => {
            closeDrawer();
            render();
            toast('Reserva confirmada', `${DAYS[d].long} · ${SLOTS[s]} · ${pistaOf(club(cid), pid).nombre}`, 'calendar-check');
          }, 520);
        });
      }, 750);
    },
    closeDrawer: () => {
      closeDrawer();
      $$('.slot.sel').forEach((s) => s.classList.remove('sel'));
    },
    join: (el) => {
      const m = MATCHES.find((x) => x.id === el.dataset.m);
      morph(el, '<span class="spin" style="width:13px;height:13px"></span>');
      setTimeout(() => {
        state.joined.add(m.id);
        state.justJoined = m.id;
        render();
        toast('Te has unido al partido', `${DAYS[m.day].w} ${DAYS[m.day].n} · ${SLOTS[m.slot]} · ${club(m.club).nombre}`, 'swords');
      }, 550);
    },
    newMatch: () => openDrawer(newMatchDrawer()),
    createMatch: (el) => finishDrawer(el, 'Partido abierto', 'Avisaremos a jugadores de nivel 3.5 de tu zona.', 'swords'),
    torneo: (el) => { state.torneo = el.dataset.t; render(); },
    newTorneo: () => openDrawer(newTorneoDrawer()),
    createTorneo: (el) => finishDrawer(el, 'Torneo creado', 'Estamos reservando las 7 pistas de sus partidos.', 'trophy'),
    newPista: () => openDrawer(newPistaDrawer()),
    createPista: (el) => {
      const c = myClub();
      const name = $('#np-n')?.value || `Pista ${c.pistas.length + 1}`;
      c.pistas.push({ id: 'g' + (c.pistas.length + 1) + Date.now(), nombre: name, tipo: 'cristal', exterior: true, precioHora: 16 });
      finishDrawer(el, 'Pista publicada', 'Ya aparece en la ficha del club.', 'layout-grid', true);
    },
    editPista: () => toast('Edición de pista', 'En la app real abre el formulario de la pista.', 'pencil'),
    upload: () => {
      myClub().fotos.push('Foto nueva');
      render();
      toast('Foto subida', 'Se ha guardado en el almacenamiento del club.', 'image');
    },
    avail: (el) => el.setAttribute('aria-pressed', el.getAttribute('aria-pressed') !== 'true'),
    toggle: (el) => el.setAttribute('aria-checked', el.getAttribute('aria-checked') !== 'true'),
    saveProfile: (el) => {
      morph(el, '<span class="spin"></span>Guardando…');
      setTimeout(() => morph(el, `${ic('check')}Guardado`, () => {
        toast('Perfil actualizado');
        setTimeout(() => morph(el, 'Guardar cambios'), 1600);
      }), 650);
    },
    setPlan: (el) => {
      const to = el.dataset.val;
      const order = ['basico', 'pro', 'premium'];
      const up = order.indexOf(to) > order.indexOf(state.plan);
      const pistas = myClub().pistas.length;
      const limitTo = PLANS[to].pistas + (state.addons.pistas && to !== 'premium' ? 2 : 0);
      if (!up && pistas > limitTo) {
        toast(`Aún no puedes bajar a ${PLANS[to].nombre}`, `Tienes ${pistas} pistas publicadas y ${PLANS[to].nombre} permite ${limitTo}. Retira ${pistas - limitTo} antes de cambiar.`, 'triangle-alert', 'rain');
        return;
      }
      if (!up) {
        toast(`Cambio a ${PLANS[to].nombre} programado`, `Se aplica el 1 de diciembre. Hasta entonces sigues en ${PLANS[state.plan].nombre}.`, 'calendar-clock');
        return;
      }
      el.classList.add('busy');
      morph(el, '<span class="spin"></span>Cambiando…');
      setTimeout(() => {
        state.plan = to;
        render();
        syncDemo();
        toast(`Plan actualizado a ${PLANS[to].nombre}`, 'Los cambios ya están activos para tus jugadores.', 'sparkles');
      }, 800);
    },
    addon: (el) => {
      const k = el.dataset.val;
      state.addons[k] = !state.addons[k];
      el.setAttribute('aria-checked', state.addons[k]);
      setTimeout(() => {
        render();
        toast(state.addons[k] ? 'Pack añadido' : 'Pack retirado', state.addons[k] ? 'Ya cuenta en tus límites.' : 'Se quita al empezar el mes siguiente.', k === 'pistas' ? 'layout-grid' : 'calendar-plus');
      }, 260);
    },
  };

  function finishDrawer(el, title, sub, icon, rerender) {
    el.classList.add('busy');
    morph(el, '<span class="spin"></span>Un momento…');
    setTimeout(() => {
      closeDrawer();
      if (rerender) render();
      toast(title, sub, icon);
    }, 750);
  }

  const HOLD = {
    booking: (id, el) => {
      const b = state.bookings.find((x) => x.id === id);
      const row = el.closest('.booking');
      const done = () => {
        b.estado = 'cancelada';
        state.mine.delete(`${b.pista}|${b.day}|${b.slot}`);
        render();
        toast('Reserva cancelada', 'Sigue en tu historial, en Canceladas. Avisamos al resto de jugadores.', 'calendar-x');
      };
      if (reduceMotion || !row.animate) return done();
      row.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(18px) scale(.98)' }], { duration: 220, easing: 'ease-out', fill: 'forwards' }).onfinish = done;
    },
    account: () => toast('Cuenta eliminada (de mentira)', 'En la app real esto hace DELETE de tu perfil.', 'trash-2', 'rain'),
  };

  /* ---------- Eventos ---------- */
  document.addEventListener('click', (e) => {
    const segBtn = e.target.closest('[data-seg] button');
    if (segBtn) {
      const s = segBtn.closest('[data-seg]');
      $$('button', s).forEach((b) => b.setAttribute('aria-pressed', b === segBtn));
      placeSeg(s);
      const fn = SEG[s.dataset.seg];
      if (fn) setTimeout(() => fn(segBtn.dataset.val), s.closest('#demo') ? 0 : 140);
      return;
    }
    const a = e.target.closest('[data-action]');
    if (a && ACTIONS[a.dataset.action]) {
      e.preventDefault();
      ACTIONS[a.dataset.action](a, e);
      return;
    }
    const demo = $('#demo');
    if (demo.classList.contains('open') && !e.target.closest('#demo')) {
      demo.classList.remove('open');
      $('.demo-btn').setAttribute('aria-expanded', 'false');
    }
  });

  $('#scrim').addEventListener('click', () => ACTIONS.closeDrawer());

  document.addEventListener('submit', (e) => {
    if (!e.target.matches('[data-form="login"]')) return;
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    btn.classList.add('busy');
    morph(btn, '<span class="spin"></span>Entrando…');
    setTimeout(() => {
      state.role = state.loginMode === 'reg' ? 'jugador' : state.acct;
      location.hash = state.role === 'admin' ? '#/club' : '#/inicio';
    }, 700);
  });

  document.addEventListener('change', (e) => {
    const el = e.target.closest('[data-change="rankClub"]');
    if (el) { state.rankClub = el.value; render(); }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      ACTIONS.closeDrawer();
      $('#demo').classList.remove('open');
    }
  });

  /* Mantener pulsado (cancelar reserva / eliminar cuenta) */
  const HOLD_MS = 1400;
  function startHold(el) {
    if (el._t) return;
    el.classList.add('holding');
    el._t = setTimeout(() => {
      el._t = null;
      el.classList.remove('holding');
      const kind = el.dataset.hold === 'account' ? 'account' : 'booking';
      HOLD[kind](el.dataset.hold, el);
    }, HOLD_MS);
  }
  function stopHold(el) {
    clearTimeout(el._t);
    el._t = null;
    el.classList.remove('holding');
  }
  document.addEventListener('pointerdown', (e) => {
    const h = e.target.closest('[data-hold]');
    if (!h || e.button !== 0) return;
    try { h.setPointerCapture(e.pointerId); } catch (_) {}
    startHold(h);
    const end = () => {
      stopHold(h);
      h.removeEventListener('pointerup', end);
      h.removeEventListener('pointercancel', end);
    };
    h.addEventListener('pointerup', end);
    h.addEventListener('pointercancel', end);
  });
  document.addEventListener('keydown', (e) => {
    const h = e.target.closest?.('[data-hold]');
    if (h && (e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); startHold(h); }
  });
  document.addEventListener('keyup', (e) => {
    const h = e.target.closest?.('[data-hold]');
    if (h && (e.key === ' ' || e.key === 'Enter')) stopHold(h);
  });

  /* Mapa ↔ lista de clubes */
  let hoverClub = null;
  document.addEventListener('mouseover', (e) => {
    const t = e.target.closest('[data-club]');
    const id = t ? t.dataset.club : null;
    if (id === hoverClub) return;
    hoverClub = id;
    $$('[data-club]').forEach((el) => el.classList.toggle('on', el.dataset.club === id));
  });

  window.addEventListener('hashchange', () => {
    closeDrawer();
    render();
  });
  window.addEventListener('resize', () => {
    $$('.seg').forEach((s) => placeSeg(s, true));
    updateNav(route(), true);
  });

  loadLogo();
  render();
  if (document.fonts) document.fonts.ready.then(() => { $$('.seg').forEach((s) => placeSeg(s, true)); updateNav(route(), true); });
})();
