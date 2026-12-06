(() => {
'use strict';

// ================== Configuración ==================
const cfg = window.APP_CONFIG || {};
const REMOTE = !!(cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY);

const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const COLORES = ['#d97706', '#059669', '#2563eb', '#db2777', '#7c3aed', '#ea580c', '#0891b2'];
const DEFAULT_CUIDADORES = ['Alba', 'Jairo', 'Raúl', 'Gloria', 'Juan José']
  .map((n, i) => ({ id: 'c' + (i + 1), nombre: n, tel: '', color: COLORES[i] }));

const FICHA = [
  ['nombre', 'Nombre completo', 'text'],
  ['documento', 'Documento de identidad', 'text'],
  ['nacimiento', 'Fecha de nacimiento / edad', 'text'],
  ['eps', 'EPS / aseguradora', 'text'],
  ['hospital', 'Hospital / habitación actual', 'text'],
  ['direccion', 'Dirección de residencia', 'text'],
  ['contacto', 'Contacto principal', 'text'],
  ['telefono', 'Teléfono del contacto', 'tel'],
  ['alerta', 'Alertas importantes', 'textarea'],
  ['diagnosticos', 'Diagnósticos y antecedentes (uno por línea)', 'textarea'],
  ['alergias', 'Alergias', 'textarea'],
  ['notas', 'Otras observaciones', 'textarea'],
];

// ================== Iconos (SVG de línea) ==================
const ICONOS = {
  heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/><path d="M3.2 12h4.3l1.5-3 3 6 1.5-3h7.3"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  clipboard: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4M12 16h4M8 11h.01M8 16h.01"/>',
  pill: '<path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z"/><path d="m8.5 8.5 7 7"/>',
  notes: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
  sunset: '<path d="M12 10V2M5.22 11.22 4 10M2 18h2M20 18h2M19 10l-1.22 1.22M22 22H2M16 18a4 4 0 0 0-8 0M16 6l-4 4-4-4"/>',
  moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  left: '<path d="m15 18-6-6 6-6"/>',
  right: '<path d="m9 18 6-6-6-6"/>',
  share: '<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="m16 6-4-4-4 4M12 2v13"/>',
  copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
  edit: '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>',
  trash: '<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4M12 17h.01"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  checkCircle: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="m9 11 3 3L22 4"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  map: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  id: '<rect x="2" y="5" width="20" height="14" rx="2"/><circle cx="8" cy="12" r="2"/><path d="M14 10h4M14 14h4"/>',
  building: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01"/>',
  shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
  cake: '<path d="M20 21v-8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8M4 16s.5-1 2-1 2.5 2 4 2 2.5-2 4-2 2.5 2 4 2 2-1 2-1M2 21h20M7 8v3M12 8v3M17 8v3M7 4h.01M12 4h.01M17 4h.01"/>',
  activity: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
};
const ic = (n, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONOS[n] || ''}</svg>`;

// ================== Utilidades ==================
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nl = s => esc(s).replace(/\n/g, '<br>');
const telHref = t => 'tel:' + String(t || '').replace(/[^\d+]/g, '');
const iniciales = n => String(n || '?').trim().split(/\s+/).slice(0, 2).map(p => p[0]).join('').toUpperCase();
const ls = {
  get: k => localStorage.getItem('amparo:' + k),
  set: (k, v) => v == null ? localStorage.removeItem('amparo:' + k) : localStorage.setItem('amparo:' + k, v),
};
const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const mondayOf = d => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
// Semana por defecto: la de mañana (el domingo ya muestra la semana siguiente)
const semanaDefecto = () => mondayOf(addDays(new Date(), 1));
const fechaCorta = d => `${d.getDate()} ${MESES[d.getMonth()]}`;
function fmtFecha(iso) {
  const d = new Date(iso);
  if (isNaN(d)) return '';
  const h = d.toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' });
  return `${DIAS[(d.getDay() + 6) % 7]} ${fechaCorta(d)}, ${h}`;
}

// ================== Estado ==================
const state = {
  kv: new Map(),
  tab: 'ficha',
  weekStart: semanaDefecto(),
  editFicha: false,
  draft: '',
  notasMax: 30,
  online: REMOTE ? null : true,
};
let pending = 0, dirty = false;

const get = k => state.kv.get(k);
const byPrefix = p => [...state.kv].filter(([k]) => k.startsWith(p));
const cuidadores = () => get('cuidadores') || DEFAULT_CUIDADORES;
const meObj = () => cuidadores().find(c => c.id === ls.get('me'));
const meName = () => (meObj() || {}).nombre || '';

// ================== Datos (Supabase o local) ==================
async function rpc(fn, args) {
  const headers = { apikey: cfg.SUPABASE_ANON_KEY, 'Content-Type': 'application/json' };
  if (cfg.SUPABASE_ANON_KEY.startsWith('eyJ')) headers.Authorization = 'Bearer ' + cfg.SUPABASE_ANON_KEY;
  const r = await fetch(cfg.SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/rpc/' + fn, {
    method: 'POST', headers, body: JSON.stringify(args),
  });
  const txt = await r.text();
  if (!r.ok) throw new Error(txt);
  return txt ? JSON.parse(txt) : null;
}

const db = {
  async list() {
    if (!REMOTE) {
      const out = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k.startsWith('kv:')) out.push({ key: k.slice(3), value: JSON.parse(localStorage.getItem(k)) });
      }
      return out;
    }
    return rpc('kv_list', { p_prefix: '' });
  },
  async set(key, value) {
    if (!REMOTE) {
      if (value == null) localStorage.removeItem('kv:' + key);
      else localStorage.setItem('kv:' + key, JSON.stringify(value));
      return;
    }
    return rpc('kv_set', { p_key: key, p_value: value, p_by: meName() || null });
  },
};

async function loadAll() {
  const rows = await db.list();
  state.kv = new Map(rows.map(r => [r.key, r.value]));
  if (REMOTE) ls.set('cache', JSON.stringify(rows));
  state.online = true;
}

async function save(key, value, { silent } = {}) {
  if (value == null) state.kv.delete(key); else state.kv.set(key, value);
  if (!silent) render();
  pending++;
  try { await db.set(key, value); state.online = true; }
  catch (e) { handleErr(e, 'No se pudo guardar. Revisa la conexión e inténtalo de nuevo.'); }
  finally { pending--; }
}

async function refresh() {
  if (pending) return;
  try {
    await loadAll();
    if (pending) return;
    if (isBusy()) dirty = true; else render();
  } catch (e) { handleErr(e, 'Sin conexión. Se muestran los últimos datos guardados.'); }
}

function isBusy() {
  const a = document.activeElement;
  return !$('#modal').hidden || (a && a.matches('input,textarea,select')) || state.editFicha || !!state.draft.trim();
}

function handleErr(e, msg) {
  console.error(e);
  state.online = false;
  toast(msg);
  if (!isBusy()) render();
}

// ================== UI general ==================
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg; t.hidden = false;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { t.hidden = true; }, 3500);
}
function openModal(titulo, html, sub = '') {
  const m = $('#modal');
  m.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">
    <div class="sheet-h"><div><h2>${titulo}</h2>${sub ? `<p class="muted">${sub}</p>` : ''}</div>
      <button class="icon-btn" data-act="closeModal" aria-label="Cerrar">${ic('x')}</button></div>
    ${html}</div>`;
  m.hidden = false;
}
function closeModal() {
  const m = $('#modal');
  m.hidden = true; m.innerHTML = '';
  if (dirty) render();
}
function compartir(texto) {
  window.open('https://wa.me/?text=' + encodeURIComponent(texto), '_blank');
}
const avatar = c => `<span class="av" style="--c:${c.color}">${esc(iniciales(c.nombre))}</span>`;

const TABS = [['ficha', 'clipboard', 'Ficha'], ['meds', 'pill', 'Medicamentos'], ['turnos', 'calendar', 'Turnos'], ['bitacora', 'notes', 'Novedades']];

function render() {
  dirty = false;
  const vistas = { turnos: renderTurnos, ficha: renderFicha, meds: renderMeds, bitacora: renderBitacora };
  $('#app').innerHTML = header() + `<main>${(vistas[state.tab] || renderTurnos)()}</main>` + navBottom();
}

function header() {
  const me = meObj();
  const st = !REMOTE ? ['local', 'Modo local'] : state.online === null ? ['wait', 'Conectando'] : state.online ? ['ok', 'Sincronizado'] : ['off', 'Sin conexión'];
  return `<header class="top">
    <div class="top-in">
      <div class="brand">
        <span class="logo">${ic('heart')}</span>
        <div><b>Cuidado de Amparo</b><small class="st ${st[0]}"><i></i>${st[1]}</small></div>
      </div>
      <nav class="tabs-top">${TABS.map(([id, i, t]) =>
        `<button data-act="tab" data-tab="${id}" class="${state.tab === id ? 'on' : ''}">${ic(i)}${t}</button>`).join('')}</nav>
      <button class="me" data-act="me">${me ? `${avatar(me)}<span>${esc(me.nombre)}</span>` : `${ic('user')}<span>¿Quién eres?</span>`}</button>
    </div>
  </header>`;
}

function navBottom() {
  return `<nav class="tabs-bottom">${TABS.map(([id, i, t]) =>
    `<button data-act="tab" data-tab="${id}" class="${state.tab === id ? 'on' : ''}">${ic(i)}<span>${t}</span></button>`).join('')}</nav>`;
}

function askMe(force) {
  if (!force && meObj()) return;
  openModal('¿Quién eres?', `<div class="pick">${cuidadores().map(c =>
    `<button data-act="pickMe" data-c="${c.id}">${avatar(c)}<span>${esc(c.nombre)}</span>${ls.get('me') === c.id ? ic('check', 'ok') : ''}</button>`).join('')}</div>`,
    'Así se registra quién escribe cada novedad. Solo se pregunta una vez en este dispositivo.');
}

const pageHead = (titulo, sub, acciones = '') =>
  `<div class="page-h"><div><h1>${titulo}</h1>${sub ? `<p class="muted">${sub}</p>` : ''}</div>${acciones ? `<div class="page-act">${acciones}</div>` : ''}</div>`;

// ================== Turnos (hora a hora, 24/7) ==================
const HORAS = Array.from({ length: 24 }, (_, h) => h);
const hh = h => String(h).padStart(2, '0');
const hLabel = h => `${hh(h % 24)}:00`;
const turnoKey = (f, h) => `turno:${f}:${hh(h)}`;
const iconHora = h => (h >= 6 && h < 12) ? 'sun' : (h >= 12 && h < 18) ? 'sunset' : 'moon';

// Agrupa horas seguidas de la misma persona: [{desde, hasta, c}]
function bloquesDia(f) {
  const out = [];
  for (const h of HORAS) {
    const c = (get(turnoKey(f, h)) || {}).c || '';
    const last = out[out.length - 1];
    if (last && last.c === c) last.hasta = h + 1; else out.push({ desde: h, hasta: h + 1, c });
  }
  return out;
}

function renderTurnos() {
  const ws = state.weekStart, we = addDays(ws, 6), hoy = ymd(new Date()), hAhora = new Date().getHours();
  const esActual = ymd(ws) === ymd(semanaDefecto());
  const cs = cuidadores();
  const cmap = Object.fromEntries(cs.map(c => [c.id, c]));
  const counts = {}; let vacias = 0;
  const fechas = Array.from({ length: 7 }, (_, i) => addDays(ws, i));
  if (state.diaSel == null || state.diaSel > 6) {
    const iHoy = fechas.findIndex(d => ymd(d) === hoy);
    state.diaSel = iHoy >= 0 ? iHoy : 0;
  }

  // cabecera de días (en celular funciona como selector)
  let head = `<div class="hc corner"></div>`;
  fechas.forEach((d, i) => {
    const f = ymd(d);
    head += `<button class="hc dayh d${i} ${f === hoy ? 'hoy' : ''} ${state.diaSel === i ? 'sel' : ''}" data-act="dia" data-i="${i}">
      <span class="dn">${DIAS[i].slice(0, 3)}</span><span class="dd">${d.getDate()}</span></button>`;
  });

  let body = '';
  for (const h of HORAS) {
    body += `<div class="hl ${h % 6 === 0 ? 'blk' : ''}">${ic(iconHora(h))}<span>${hLabel(h)}</span></div>`;
    fechas.forEach((d, i) => {
      const f = ymd(d);
      const c = cmap[(get(turnoKey(f, h)) || {}).c];
      if (c) counts[c.id] = (counts[c.id] || 0) + 1; else vacias++;
      const ahora = f === hoy && h === hAhora;
      body += `<button class="cell d${i} ${c ? 'lleno' : 'vacio'} ${ahora ? 'ahora' : ''} ${h % 6 === 0 ? 'blk' : ''}" data-act="turno" data-f="${f}" data-h="${h}"
        ${c ? `style="--c:${c.color}"` : ''} aria-label="${DIAS[i]} ${hLabel(h)}">
        ${c ? `${avatar(c)}<span class="nm">${esc(c.nombre)}</span>` : `<span class="add">${ic('plus')}</span>`}</button>`;
    });
  }

  return `
  ${pageHead('Turnos de cuidado', `${fechaCorta(ws)} – ${fechaCorta(we)} ${we.getFullYear()} · hora a hora`,
    `<div class="week-nav">
      <button class="icon-btn" data-act="prev" aria-label="Semana anterior">${ic('left')}</button>
      <button class="btn ghost sm" data-act="today" ${esActual ? 'disabled' : ''}>Semana actual</button>
      <button class="icon-btn" data-act="next" aria-label="Semana siguiente">${ic('right')}</button>
    </div>`)}
  <div class="summary card">
    <div class="sum-list">${cs.map(c => `<span class="sum">${avatar(c)}<span>${esc(c.nombre)}</span><b>${counts[c.id] || 0} h</b></span>`).join('')}</div>
    ${vacias ? `<span class="pill warn">${ic('alert')}${vacias} horas sin cubrir</span>` : `<span class="pill ok">${ic('checkCircle')}Semana cubierta</span>`}
  </div>
  <div class="card hgrid" data-sel="${state.diaSel}">${head}${body}</div>
  <div class="actions">
    <button class="btn primary" data-act="shareSemana">${ic('share')}Compartir semana</button>
    <button class="btn" data-act="copyweek">${ic('copy')}Copiar semana anterior</button>
    <button class="btn" data-act="editCuid">${ic('users')}Cuidadores</button>
  </div>`;
}

function pickTurno(f, h) {
  h = +h;
  const d = new Date(f + 'T00:00');
  const actual = (get(turnoKey(f, h)) || {}).c;
  // fin sugerido: hasta donde siga la misma persona (o vacío) desde esta hora
  let fin = h + 1;
  while (fin < 24 && ((get(turnoKey(f, fin)) || {}).c || '') === (actual || '')) fin++;
  if (!actual) fin = h + 1;
  const opts = [];
  for (let e = h + 1; e <= 24; e++) opts.push(`<option value="${e}" ${e === fin ? 'selected' : ''}>${e === 24 ? '24:00 (medianoche)' : hLabel(e)} · ${e - h} h</option>`);
  openModal(`${DIAS[(d.getDay() + 6) % 7]} ${fechaCorta(d)}`,
    `<div class="range">
      <label><span>Desde</span><b>${hLabel(h)}</b></label>
      <label><span>Hasta</span><select id="hasta">${opts.join('')}</select></label>
    </div>
    <div class="pick">
      ${cuidadores().map(c => `<button data-act="pick" data-f="${f}" data-h="${h}" data-c="${c.id}" class="${actual === c.id ? 'on' : ''}">${avatar(c)}<span>${esc(c.nombre)}</span>${actual === c.id ? ic('check', 'ok') : ''}</button>`).join('')}
      <button data-act="pick" data-f="${f}" data-h="${h}" data-c="" class="clear">${ic('x')}<span>Dejar sin asignar</span></button>
    </div>`, 'Elige hasta qué hora y luego quién cubre ese tiempo.');
}

function asignarRango(f, h, c) {
  const hasta = +(($('#hasta') || {}).value || h + 1);
  for (let x = +h; x < hasta; x++) save(turnoKey(f, x), c ? { c } : null, { silent: true });
  render();
  const n = hasta - h;
  toast(c ? `Asignadas ${n} h` : `${n} h sin asignar`);
}

function textoSemana() {
  const ws = state.weekStart, we = addDays(ws, 6);
  const cmap = Object.fromEntries(cuidadores().map(c => [c.id, c.nombre]));
  let t = `*Turnos de cuidado – Amparo*\n${fechaCorta(ws)} al ${fechaCorta(we)}\n`;
  for (let i = 0; i < 7; i++) {
    const d = addDays(ws, i), f = ymd(d);
    t += `\n*${DIAS[i]} ${d.getDate()}*\n`;
    for (const b of bloquesDia(f)) t += `${hLabel(b.desde)}–${hLabel(b.hasta)}: ${cmap[b.c] || 'SIN ASIGNAR'}\n`;
  }
  return t + `\n${location.href.split(/[?#]/)[0]}`;
}

function copiarSemanaAnterior() {
  if (!confirm('¿Copiar los turnos de la semana anterior en las horas vacías de esta semana?')) return;
  let n = 0;
  for (let i = 0; i < 7; i++) for (const h of HORAS) {
    const src = get(turnoKey(ymd(addDays(state.weekStart, i - 7)), h));
    const dst = turnoKey(ymd(addDays(state.weekStart, i)), h);
    if (src && !get(dst)) { save(dst, src, { silent: true }); n++; }
  }
  render();
  toast(n ? `Se copiaron ${n} horas` : 'No había turnos para copiar');
}

// ----- cuidadores -----
const cuidRow = c => `<div class="crow" data-id="${esc(c.id)}">
  <input type="color" name="color" value="${esc(c.color)}" aria-label="Color">
  <input name="nombre" value="${esc(c.nombre)}" placeholder="Nombre" required>
  <input name="tel" type="tel" value="${esc(c.tel)}" placeholder="Teléfono">
  <button type="button" class="icon-btn" data-act="delCuid" aria-label="Quitar">${ic('trash')}</button></div>`;

function editCuid() {
  openModal('Cuidadores', `<form data-form="cuid">
      <div id="cuidList">${cuidadores().map(cuidRow).join('')}</div>
      <button type="button" class="btn full" data-act="addCuid">${ic('plus')}Agregar cuidador</button>
      <div class="form-end"><button type="button" class="btn" data-act="closeModal">Cancelar</button><button class="btn primary">Guardar</button></div>
    </form>`, 'Nombre, teléfono y color de cada persona.');
}

// ================== Ficha ==================
const dato = (i, l, v) => v ? `<div class="dato">${ic(i)}<div><span>${l}</span><b>${v}</b></div></div>` : '';

function renderFicha() {
  const p = get('paciente') || {};
  if (state.editFicha) {
    return `${pageHead('Editar ficha', 'Los cambios se ven de inmediato en todos los dispositivos.')}
      <form class="card form" data-form="ficha">
      ${FICHA.map(([k, l, t]) => `<label class="${t === 'textarea' ? 'wide' : ''}"><span>${l}</span>${t === 'textarea'
        ? `<textarea name="${k}" rows="${k === 'diagnosticos' ? 7 : 3}">${esc(p[k])}</textarea>`
        : `<input name="${k}" type="${t}" value="${esc(p[k])}">`}</label>`).join('')}
      <div class="form-end wide"><button type="button" class="btn" data-act="cancelFicha">Cancelar</button><button class="btn primary">Guardar cambios</button></div>
    </form>`;
  }
  if (!p.nombre) {
    return `<div class="card empty">${ic('clipboard')}<p>Aún no hay datos de la paciente.</p><button class="btn primary" data-act="editFicha">Completar ficha</button></div>`;
  }
  const diag = (p.diagnosticos || '').split('\n').map(s => s.trim()).filter(Boolean);
  return `
    ${pageHead('Ficha de la paciente', '', `<button class="btn" data-act="shareFicha">${ic('share')}Compartir</button><button class="btn primary" data-act="editFicha">${ic('edit')}Editar</button>`)}
    ${p.alerta ? `<div class="alert">${ic('alert')}<div><b>Importante</b><p>${nl(p.alerta)}</p></div></div>` : ''}
    <div class="grid2">
      <div class="card">
        <div class="patient">
          <span class="av lg" style="--c:#0f766e">${esc(iniciales(p.nombre))}</span>
          <div><h2>${esc(p.nombre)}</h2>${p.hospital ? `<span class="pill info">${ic('building')}${esc(p.hospital)}</span>` : ''}</div>
        </div>
        <div class="datos">
          ${dato('id', 'Documento', esc(p.documento))}
          ${dato('cake', 'Nacimiento / edad', esc(p.nacimiento))}
          ${dato('shield', 'EPS', esc(p.eps))}
          ${dato('map', 'Dirección', esc(p.direccion))}
          ${p.contacto || p.telefono ? dato('phone', 'Contacto principal', `${esc(p.contacto)}${p.telefono ? ` · <a href="${telHref(p.telefono)}">${esc(p.telefono)}</a>` : ''}`) : ''}
        </div>
      </div>
      <div class="card">
        <h3 class="card-t">${ic('activity')}Diagnósticos y antecedentes</h3>
        ${diag.length ? `<ul class="list">${diag.map(d => `<li>${esc(d)}</li>`).join('')}</ul>` : '<p class="muted">Sin registrar.</p>'}
        ${p.alergias ? `<h3 class="card-t sep">${ic('alert')}Alergias</h3><p>${nl(p.alergias)}</p>` : ''}
        ${p.notas ? `<h3 class="card-t sep">${ic('notes')}Observaciones</h3><p>${nl(p.notas)}</p>` : ''}
      </div>
    </div>
    <div class="card">
      <h3 class="card-t">${ic('users')}Cuidadores</h3>
      <ul class="people">${cuidadores().map(c =>
        `<li>${avatar(c)}<span>${esc(c.nombre)}</span>${c.tel ? `<a class="btn sm" href="${telHref(c.tel)}">${ic('phone')}${esc(c.tel)}</a>` : '<span class="muted sm">Sin teléfono</span>'}</li>`).join('')}</ul>
    </div>`;
}

function textoFicha() {
  const p = get('paciente') || {};
  let t = `*${p.nombre || 'Paciente'}*\n`;
  for (const [k, l] of [['documento', 'Documento'], ['eps', 'EPS'], ['hospital', 'Hospital'], ['direccion', 'Dirección']])
    if (p[k]) t += `${l}: ${p[k]}\n`;
  if (p.contacto || p.telefono) t += `Contacto: ${p.contacto || ''} ${p.telefono || ''}\n`;
  if (p.alerta) t += `\n*IMPORTANTE:* ${p.alerta}\n`;
  if (p.diagnosticos) t += `\n*Diagnósticos y antecedentes:*\n${p.diagnosticos.split('\n').filter(s => s.trim()).map(s => '• ' + s.trim()).join('\n')}\n`;
  if (p.alergias) t += `\n*Alergias:* ${p.alergias}\n`;
  const ms = meds().filter(m => !m.suspendido);
  if (ms.length) t += `\n*Medicamentos:*\n` + ms.map(m => `• ${m.nombre}${m.dosis ? ' – ' + m.dosis : ''}${m.horario ? ' (' + m.horario + ')' : ''}`).join('\n');
  return t;
}

// ================== Medicamentos ==================
const meds = () => byPrefix('med:').map(([k, v]) => ({ ...v, key: k }))
  .sort((a, b) => (!!a.suspendido - !!b.suspendido) || ((+a.orden || 99) - (+b.orden || 99)) || String(a.nombre).localeCompare(String(b.nombre)));

function renderMeds() {
  const ms = meds();
  const activos = ms.filter(m => !m.suspendido).length;
  return `
    ${pageHead('Medicamentos', `${activos} activos${ms.length > activos ? ` · ${ms.length - activos} suspendidos` : ''}`,
      `<button class="btn primary" data-act="newMed">${ic('plus')}Agregar</button>`)}
    ${ms.length ? `<div class="meds">${ms.map(m => `
      <article class="card med ${m.suspendido ? 'susp' : ''}">
        <div class="med-h">
          <span class="med-ic ${m.orden ? 'num' : ''}" title="${m.orden ? 'Orden de toma' : ''}">${m.orden ? esc(m.orden) : ic('pill')}</span>
          <div class="med-t"><h3>${esc(m.nombre)}</h3>${m.dosis ? `<span>${esc(m.dosis)}</span>` : ''}</div>
          ${m.suspendido ? '<span class="pill">Suspendido</span>' : ''}
        </div>
        <div class="med-b">
          ${m.horario ? `<p>${ic('clock')}${esc(m.horario)}</p>` : `<p class="muted">${ic('clock')}Horario sin definir</p>`}
          ${m.motivo ? `<p>${ic('activity')}${esc(m.motivo)}</p>` : ''}
          ${m.notas ? `<p class="muted note">${nl(m.notas)}</p>` : ''}
        </div>
        <div class="med-f">
          <button class="btn sm ghost" data-act="editMed" data-k="${esc(m.key)}">${ic('edit')}Editar</button>
          <button class="btn sm ghost danger" data-act="delMed" data-k="${esc(m.key)}">${ic('trash')}Eliminar</button>
        </div>
      </article>`).join('')}</div>`
    : `<div class="card empty">${ic('pill')}<p>Todavía no hay medicamentos registrados.</p></div>`}`;
}

function medForm(m = {}) {
  const campo = (k, l, ph = '') => `<label><span>${l}</span><input name="${k}" value="${esc(m[k])}" placeholder="${ph}"></label>`;
  openModal(m.key ? 'Editar medicamento' : 'Nuevo medicamento', `<form data-form="med" class="form">
      <input type="hidden" name="key" value="${esc(m.key || '')}">
      <label class="wide"><span>Nombre</span><input name="nombre" value="${esc(m.nombre)}" required placeholder="Ej. Losartán"></label>
      ${campo('dosis', 'Dosis', 'Ej. 50 mg, 1 tableta')}
      ${campo('horario', 'Horario', 'Ej. 7:00 am en ayunas')}
      <label><span>Orden de toma</span><input name="orden" type="number" min="1" value="${esc(m.orden)}" placeholder="Ej. 1"></label>
      <label class="wide"><span>Indicación</span><input name="motivo" value="${esc(m.motivo)}" placeholder="Ej. presión arterial"></label>
      <label class="wide"><span>Notas</span><textarea name="notas" rows="2" placeholder="Ej. tomar con comida">${esc(m.notas)}</textarea></label>
      <label class="check wide"><input type="checkbox" name="suspendido" ${m.suspendido ? 'checked' : ''}><span>Suspendido (ya no lo toma)</span></label>
      <div class="form-end wide"><button type="button" class="btn" data-act="closeModal">Cancelar</button><button class="btn primary">Guardar</button></div>
    </form>`);
}

// ================== Novedades ==================
function renderBitacora() {
  const todas = byPrefix('nota:').sort((a, b) => b[0].localeCompare(a[0]));
  const notas = todas.slice(0, state.notasMax);
  const cmap = Object.fromEntries(cuidadores().map(c => [c.nombre, c]));
  return `
    ${pageHead('Novedades', 'Registro de cada turno: estado, signos vitales, indicaciones médicas, pendientes.')}
    <form class="card compose" data-form="nota">
      <textarea name="texto" rows="3" data-draft placeholder="Escribe una novedad…">${esc(state.draft)}</textarea>
      <div class="compose-f"><span class="muted sm">${meName() ? `Publicando como <b>${esc(meName())}</b>` : 'Elige tu nombre arriba a la derecha'}</span><button class="btn primary">Guardar</button></div>
    </form>
    ${notas.length ? `<div class="timeline">${notas.map(([k, n]) => {
      const c = cmap[n.autor] || { nombre: n.autor || '?', color: '#94a3b8' };
      return `<article class="note-item">
        ${avatar(c)}
        <div class="card note">
          <div class="note-h"><b>${esc(n.autor || 'Sin nombre')}</b><span class="muted sm">${fmtFecha(n.fecha)}</span>
            <button class="icon-btn sm" data-act="delNota" data-k="${esc(k)}" aria-label="Borrar">${ic('trash')}</button></div>
          <p>${nl(n.texto)}</p>
        </div></article>`;
    }).join('')}</div>` : `<div class="card empty">${ic('notes')}<p>Todavía no hay novedades.</p></div>`}
    ${todas.length > notas.length ? '<button class="btn full" data-act="moreNotas">Ver anteriores</button>' : ''}`;
}

// ================== Eventos ==================
document.addEventListener('click', e => {
  if (e.target.id === 'modal') return closeModal();
  const b = e.target.closest('[data-act]');
  if (!b) return;
  const ds = b.dataset;
  switch (ds.act) {
    case 'tab': state.tab = ds.tab; ls.set('tab', ds.tab); state.editFicha = false; render(); scrollTo(0, 0); break;
    case 'prev': state.weekStart = addDays(state.weekStart, -7); state.diaSel = null; render(); break;
    case 'next': state.weekStart = addDays(state.weekStart, 7); state.diaSel = null; render(); break;
    case 'today': state.weekStart = semanaDefecto(); state.diaSel = null; render(); break;
    case 'turno': pickTurno(ds.f, ds.h); break;
    case 'dia': state.diaSel = +ds.i; render(); break;
    case 'pick': asignarRango(ds.f, ds.h, ds.c); closeModal(); break;
    case 'copyweek': copiarSemanaAnterior(); break;
    case 'shareSemana': compartir(textoSemana()); break;
    case 'editCuid': editCuid(); break;
    case 'addCuid': {
      const n = document.querySelectorAll('.crow').length;
      $('#cuidList').insertAdjacentHTML('beforeend', cuidRow({ id: 'c' + Date.now(), nombre: '', tel: '', color: COLORES[n % COLORES.length] }));
      $('#cuidList .crow:last-child input[name=nombre]').focus();
      break;
    }
    case 'delCuid':
      if (document.querySelectorAll('.crow').length > 1) b.closest('.crow').remove();
      break;
    case 'closeModal': closeModal(); break;
    case 'me': askMe(true); break;
    case 'pickMe': ls.set('me', ds.c); closeModal(); render(); break;
    case 'editFicha': state.editFicha = true; render(); scrollTo(0, 0); break;
    case 'cancelFicha': state.editFicha = false; render(); break;
    case 'shareFicha': compartir(textoFicha()); break;
    case 'newMed': medForm(); break;
    case 'editMed': medForm({ ...get(ds.k), key: ds.k }); break;
    case 'delMed': if (confirm('¿Eliminar este medicamento? Si ya no lo toma, es mejor marcarlo como suspendido.')) save(ds.k, null); break;
    case 'delNota': if (confirm('¿Borrar esta novedad?')) save(ds.k, null); break;
    case 'moreNotas': state.notasMax += 30; render(); break;
  }
});

document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#modal').hidden) closeModal(); });
document.addEventListener('input', e => { if (e.target.matches('[data-draft]')) state.draft = e.target.value; });

document.addEventListener('submit', e => {
  const f = e.target.closest('form[data-form]');
  if (!f) return;
  e.preventDefault();
  const data = Object.fromEntries(new FormData(f));
  switch (f.dataset.form) {
    case 'cuid': {
      const lista = [...f.querySelectorAll('.crow')].map(r => ({
        id: r.dataset.id,
        nombre: r.querySelector('[name=nombre]').value.trim(),
        tel: r.querySelector('[name=tel]').value.trim(),
        color: r.querySelector('[name=color]').value,
      })).filter(c => c.nombre);
      closeModal();
      save('cuidadores', lista);
      break;
    }
    case 'ficha':
      state.editFicha = false;
      save('paciente', { ...(get('paciente') || {}), ...data });
      toast('Ficha guardada');
      break;
    case 'med': {
      const key = data.key || 'med:' + Date.now();
      const m = { nombre: data.nombre.trim(), dosis: data.dosis, horario: data.horario, orden: data.orden ? +data.orden : '', motivo: data.motivo, notas: data.notas, suspendido: data.suspendido === 'on' };
      closeModal();
      save(key, m);
      break;
    }
    case 'nota': {
      const texto = (data.texto || '').trim();
      if (!texto) return;
      state.draft = '';
      save('nota:' + Date.now() + '-' + Math.random().toString(36).slice(2, 6), { fecha: new Date().toISOString(), autor: meName(), texto });
      toast('Novedad guardada');
      break;
    }
  }
});

// ================== Inicio ==================
async function start() {
  if (REMOTE) {
    const c = ls.get('cache');
    if (c) try { state.kv = new Map(JSON.parse(c).map(r => [r.key, r.value])); } catch (_) {}
  }
  render();
  try { await loadAll(); render(); }
  catch (e) { handleErr(e, 'Sin conexión. Se muestran los últimos datos guardados.'); }
  askMe();
  setInterval(() => { if (document.visibilityState === 'visible') refresh(); }, 20000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') refresh(); });
}

start();
})();
