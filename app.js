(() => {
'use strict';

// ================== Configuración ==================
const cfg = window.APP_CONFIG || {};
const REMOTE = !!(cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY);

const FRANJAS = [
  { id: 'm', nombre: 'Mañana', horas: '6 am – 2 pm',  icon: '🌅' },
  { id: 't', nombre: 'Tarde',  horas: '2 pm – 10 pm', icon: '🌇' },
  { id: 'n', nombre: 'Noche',  horas: '10 pm – 6 am', icon: '🌙' },
];
const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const COLORES = ['#ffd166', '#7bdcb5', '#8ecae6', '#f4a3c4', '#c3b1f7', '#ffb47a', '#b5d99c'];
const DEFAULT_CUIDADORES = ['Alba', 'Jairo', 'Raúl', 'Gloria', 'Juan José']
  .map((n, i) => ({ id: 'c' + (i + 1), nombre: n, tel: '', color: COLORES[i] }));

const FICHA = [
  ['nombre', 'Nombre completo', 'text'],
  ['documento', 'Documento (CC)', 'text'],
  ['nacimiento', 'Fecha de nacimiento / edad', 'text'],
  ['eps', 'EPS / seguro', 'text'],
  ['hospital', 'Hospital / habitación actual', 'text'],
  ['direccion', 'Dirección de la casa', 'text'],
  ['contacto', 'Contacto principal', 'text'],
  ['telefono', 'Teléfono del contacto', 'tel'],
  ['alerta', '⚠️ Alertas importantes (se muestran en rojo)', 'textarea'],
  ['diagnosticos', 'Enfermedades y antecedentes (una por línea)', 'textarea'],
  ['alergias', 'Alergias', 'textarea'],
  ['notas', 'Otras notas', 'textarea'],
];

// ================== Utilidades ==================
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nl = s => esc(s).replace(/\n/g, '<br>');
const telHref = t => 'tel:' + String(t || '').replace(/[^\d+]/g, '');
const ls = {
  get: k => localStorage.getItem('amparo:' + k),
  set: (k, v) => v == null ? localStorage.removeItem('amparo:' + k) : localStorage.setItem('amparo:' + k, v),
};
const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const mondayOf = d => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
const fechaCorta = d => `${d.getDate()} ${MESES[d.getMonth()]}`;
function fmtFecha(iso) {
  const d = new Date(iso);
  if (isNaN(d)) return '';
  const h = d.toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' });
  return `${DIAS[(d.getDay() + 6) % 7]} ${fechaCorta(d)} · ${h}`;
}

// ================== Estado ==================
const state = {
  kv: new Map(),
  tab: ls.get('tab') || 'turnos',
  weekStart: mondayOf(new Date()),
  editFicha: false,
  draft: '',
  notasMax: 30,
  online: !REMOTE ? true : false,
};
let pending = 0, dirty = false, started = false;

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
  if (!r.ok) { const e = new Error(txt); e.pin = /PIN incorrecto/.test(txt); throw e; }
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
    return rpc('kv_list', { p_pin: ls.get('pin'), p_prefix: '' });
  },
  async set(key, value) {
    if (!REMOTE) {
      if (value == null) localStorage.removeItem('kv:' + key);
      else localStorage.setItem('kv:' + key, JSON.stringify(value));
      return;
    }
    return rpc('kv_set', { p_pin: ls.get('pin'), p_key: key, p_value: value, p_by: meName() || null });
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
  catch (e) { handleErr(e, '❌ No se pudo guardar. Revisa tu internet e inténtalo de nuevo.'); }
  finally { pending--; }
}

async function refresh() {
  if (pending || (REMOTE && !ls.get('pin'))) return;
  try {
    await loadAll();
    if (pending) return;
    if (isBusy()) dirty = true; else render();
  } catch (e) { handleErr(e, 'Sin conexión. Mostrando los últimos datos guardados.'); }
}

function isBusy() {
  const a = document.activeElement;
  return !$('#modal').hidden || (a && a.matches('input,textarea,select')) || state.editFicha || !!state.draft.trim();
}

function handleErr(e, msg) {
  console.error(e);
  if (e.pin) {
    ls.set('pin', null);
    closeModal();
    renderLogin('PIN incorrecto. Pídelo a la familia.');
    return;
  }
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
function openModal(html) {
  const m = $('#modal');
  m.innerHTML = `<div class="sheet">${html}</div>`;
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

function render() {
  dirty = false;
  if (REMOTE && !ls.get('pin')) return renderLogin();
  const vistas = { turnos: renderTurnos, ficha: renderFicha, meds: renderMeds, bitacora: renderBitacora };
  $('#app').innerHTML = header() + `<main>${(vistas[state.tab] || renderTurnos)()}</main>` + nav();
}

function header() {
  const me = meObj();
  const st = !REMOTE ? ['local', 'Modo prueba: solo en este equipo'] : state.online ? ['ok', 'Sincronizado'] : ['off', 'Sin conexión'];
  return `<header>
    <div><h1>💙 Cuidado de Amparo</h1><small class="st ${st[0]}">● ${st[1]}</small></div>
    <button class="me" data-act="me">${me ? `<i style="background:${me.color}"></i>${esc(me.nombre)}` : '¿Quién eres?'}</button>
  </header>`;
}

function nav() {
  const items = [['turnos', '🗓️', 'Turnos'], ['ficha', '🩺', 'Ficha'], ['meds', '💊', 'Medicinas'], ['bitacora', '📝', 'Novedades']];
  return `<nav>${items.map(([id, ic, t]) =>
    `<button data-act="tab" data-tab="${id}" class="${state.tab === id ? 'on' : ''}"><span>${ic}</span>${t}</button>`).join('')}</nav>`;
}

function renderLogin(err) {
  $('#app').innerHTML = `<div class="login">
    <div class="card">
      <h1>💙 Cuidado de Amparo</h1>
      <p>Escribe el PIN de la familia</p>
      <form data-form="pin">
        <input name="pin" type="password" autocomplete="current-password" required autofocus>
        ${err ? `<p class="err">${esc(err)}</p>` : ''}
        <button class="btn">Entrar</button>
      </form>
    </div></div>`;
}

function askMe(force) {
  if (!force && meObj()) return;
  openModal(`<h2>¿Quién eres?</h2>
    <p class="muted">Así sabemos quién escribe las novedades. Solo se pregunta una vez en este celular.</p>
    <div class="pick">${cuidadores().map(c =>
      `<button data-act="pickMe" data-c="${c.id}" style="--c:${c.color}">${esc(c.nombre)}</button>`).join('')}</div>`);
}

// ================== Turnos ==================
function renderTurnos() {
  const ws = state.weekStart, we = addDays(ws, 6), hoy = ymd(new Date());
  const esActual = ymd(ws) === ymd(mondayOf(new Date()));
  const cs = cuidadores();
  const cmap = Object.fromEntries(cs.map(c => [c.id, c]));
  const counts = {}; let vacios = 0, days = '';

  for (let i = 0; i < 7; i++) {
    const d = addDays(ws, i), f = ymd(d);
    let slots = '';
    for (const fr of FRANJAS) {
      const t = get(`turno:${f}:${fr.id}`);
      const c = t && cmap[t.c];
      if (c) counts[c.id] = (counts[c.id] || 0) + 1; else vacios++;
      slots += `<button class="slot ${c ? '' : 'vacio'}" data-act="turno" data-f="${f}" data-fr="${fr.id}" ${c ? `style="--c:${c.color}"` : ''}>
        <span class="fr">${fr.icon} ${fr.nombre}</span><span class="who">${c ? esc(c.nombre) : 'Sin asignar'}</span></button>`;
    }
    days += `<div class="day ${f === hoy ? 'hoy' : ''}">
      <div class="dh"><b>${DIAS[i]}</b><span>${fechaCorta(d)}</span>${f === hoy ? '<em>Hoy</em>' : ''}</div>${slots}</div>`;
  }

  return `
  <section class="toolbar">
    <button class="ic" data-act="prev" aria-label="Semana anterior">‹</button>
    <div class="rango"><b>${fechaCorta(ws)} – ${fechaCorta(we)} ${we.getFullYear()}</b>
      ${esActual ? '<span class="muted">Esta semana</span>' : '<button class="link" data-act="today">Volver a esta semana</button>'}</div>
    <button class="ic" data-act="next" aria-label="Semana siguiente">›</button>
  </section>
  <div class="resumen">
    ${cs.map(c => `<span class="chip" style="--c:${c.color}">${esc(c.nombre)} <b>${counts[c.id] || 0}</b></span>`).join('')}
    ${vacios ? `<span class="chip warn">⚠️ ${vacios} sin asignar</span>` : '<span class="chip okc">✅ Semana completa</span>'}
  </div>
  <div class="week">${days}</div>
  <p class="horas muted">${FRANJAS.map(f => `${f.icon} ${f.nombre}: ${f.horas}`).join(' · ')}</p>
  <div class="acciones">
    <button class="btn" data-act="shareSemana">📲 Enviar semana por WhatsApp</button>
    <button class="btn sec" data-act="copyweek">📋 Copiar semana anterior</button>
    <button class="btn sec" data-act="editCuid">👥 Editar cuidadores</button>
  </div>`;
}

function pickTurno(f, frId) {
  const d = new Date(f + 'T00:00');
  const fr = FRANJAS.find(x => x.id === frId);
  const actual = (get(`turno:${f}:${frId}`) || {}).c;
  openModal(`<h2>${fr.icon} ${fr.nombre} · ${DIAS[(d.getDay() + 6) % 7]} ${fechaCorta(d)}</h2>
    <p class="muted">${fr.horas} — ¿Quién cuida?</p>
    <div class="pick">
      ${cuidadores().map(c => `<button data-act="pick" data-f="${f}" data-fr="${frId}" data-c="${c.id}" class="${actual === c.id ? 'on' : ''}" style="--c:${c.color}">${esc(c.nombre)}${actual === c.id ? ' ✓' : ''}</button>`).join('')}
      <button data-act="pick" data-f="${f}" data-fr="${frId}" data-c="" class="vaciar">Dejar sin asignar</button>
    </div>`);
}

function textoSemana() {
  const ws = state.weekStart, we = addDays(ws, 6);
  const cmap = Object.fromEntries(cuidadores().map(c => [c.id, c.nombre]));
  let t = `🗓️ *Turnos de cuidado – Amparo*\n${fechaCorta(ws)} al ${fechaCorta(we)}\n`;
  for (let i = 0; i < 7; i++) {
    const d = addDays(ws, i), f = ymd(d);
    t += `\n*${DIAS[i]} ${d.getDate()}*\n`;
    for (const fr of FRANJAS) {
      const c = cmap[(get(`turno:${f}:${fr.id}`) || {}).c];
      t += `${fr.icon} ${fr.nombre}: ${c || '⚠️ SIN ASIGNAR'}\n`;
    }
  }
  return t + `\n${location.href.split('#')[0]}`;
}

function copiarSemanaAnterior() {
  if (!confirm('¿Copiar los turnos de la semana anterior en los espacios vacíos de esta semana?')) return;
  let n = 0;
  for (let i = 0; i < 7; i++) for (const fr of FRANJAS) {
    const src = get(`turno:${ymd(addDays(state.weekStart, i - 7))}:${fr.id}`);
    const dst = `turno:${ymd(addDays(state.weekStart, i))}:${fr.id}`;
    if (src && !get(dst)) { save(dst, src, { silent: true }); n++; }
  }
  render();
  toast(n ? `✅ Se copiaron ${n} turnos` : 'No había turnos para copiar');
}

// ----- cuidadores -----
const cuidRow = c => `<div class="crow" data-id="${esc(c.id)}">
  <input type="color" name="color" value="${esc(c.color)}" aria-label="Color">
  <input name="nombre" value="${esc(c.nombre)}" placeholder="Nombre" required>
  <input name="tel" type="tel" value="${esc(c.tel)}" placeholder="Teléfono">
  <button type="button" class="ic del" data-act="delCuid" aria-label="Quitar">✕</button></div>`;

function editCuid() {
  openModal(`<h2>👥 Cuidadores</h2>
    <form data-form="cuid">
      <div id="cuidList">${cuidadores().map(cuidRow).join('')}</div>
      <button type="button" class="btn sec full" data-act="addCuid">+ Agregar cuidador</button>
      <div class="row-end"><button type="button" class="btn sec" data-act="closeModal">Cancelar</button><button class="btn">Guardar</button></div>
    </form>`);
}

// ================== Ficha ==================
const fila = (l, v) => v ? `<dt>${l}</dt><dd>${esc(v)}</dd>` : '';

function renderFicha() {
  const p = get('paciente') || {};
  if (state.editFicha) {
    return `<form class="card" data-form="ficha"><h2>✏️ Editar ficha</h2>
      ${FICHA.map(([k, l, t]) => `<label>${l}${t === 'textarea'
        ? `<textarea name="${k}" rows="${k === 'diagnosticos' ? 7 : 3}">${esc(p[k])}</textarea>`
        : `<input name="${k}" type="${t}" value="${esc(p[k])}">`}</label>`).join('')}
      <div class="row-end"><button type="button" class="btn sec" data-act="cancelFicha">Cancelar</button><button class="btn">Guardar</button></div>
    </form>`;
  }
  if (!p.nombre) {
    return `<div class="card center"><p>Aún no hay datos de la paciente.</p><button class="btn" data-act="editFicha">Completar ficha</button></div>`;
  }
  const diag = (p.diagnosticos || '').split('\n').map(s => s.trim()).filter(Boolean);
  return `
    ${p.alerta ? `<div class="alerta">⚠️ ${nl(p.alerta)}</div>` : ''}
    <div class="card">
      <h2 class="nombre">${esc(p.nombre)}</h2>
      <dl>
        ${fila('Documento', p.documento)}${fila('Nacimiento / edad', p.nacimiento)}${fila('EPS', p.eps)}
        ${fila('Hospital / habitación', p.hospital)}${fila('Dirección', p.direccion)}
        ${p.contacto || p.telefono ? `<dt>Contacto</dt><dd>${esc(p.contacto)} ${p.telefono ? `<a href="${telHref(p.telefono)}">📞 ${esc(p.telefono)}</a>` : ''}</dd>` : ''}
      </dl>
    </div>
    ${diag.length ? `<div class="card"><h3>Enfermedades y antecedentes</h3><ul class="diag">${diag.map(d => `<li>${esc(d)}</li>`).join('')}</ul></div>` : ''}
    ${p.alergias ? `<div class="card"><h3>Alergias</h3><p>${nl(p.alergias)}</p></div>` : ''}
    ${p.notas ? `<div class="card"><h3>Notas</h3><p>${nl(p.notas)}</p></div>` : ''}
    <div class="card"><h3>Cuidadores</h3><ul class="tels">${cuidadores().map(c =>
      `<li><i style="background:${c.color}"></i><span>${esc(c.nombre)}</span>${c.tel ? `<a href="${telHref(c.tel)}">📞 ${esc(c.tel)}</a>` : ''}</li>`).join('')}</ul></div>
    <div class="acciones">
      <button class="btn" data-act="editFicha">✏️ Editar ficha</button>
      <button class="btn sec" data-act="shareFicha">📲 Compartir ficha y medicinas</button>
    </div>`;
}

function textoFicha() {
  const p = get('paciente') || {};
  let t = `🩺 *${p.nombre || 'Paciente'}*\n`;
  for (const [k, l] of [['documento', 'Documento'], ['eps', 'EPS'], ['hospital', 'Hospital'], ['direccion', 'Dirección']])
    if (p[k]) t += `${l}: ${p[k]}\n`;
  if (p.contacto || p.telefono) t += `Contacto: ${p.contacto || ''} ${p.telefono || ''}\n`;
  if (p.alerta) t += `\n⚠️ *IMPORTANTE:* ${p.alerta}\n`;
  if (p.diagnosticos) t += `\n*Enfermedades y antecedentes:*\n${p.diagnosticos.split('\n').filter(s => s.trim()).map(s => '• ' + s.trim()).join('\n')}\n`;
  if (p.alergias) t += `\n*Alergias:* ${p.alergias}\n`;
  const ms = meds().filter(m => !m.suspendido);
  if (ms.length) t += `\n💊 *Medicamentos:*\n` + ms.map(m => `• ${m.nombre}${m.dosis ? ' – ' + m.dosis : ''}${m.horario ? ' (' + m.horario + ')' : ''}`).join('\n');
  return t;
}

// ================== Medicinas ==================
const meds = () => byPrefix('med:').map(([k, v]) => ({ ...v, key: k }))
  .sort((a, b) => (!!a.suspendido - !!b.suspendido) || String(a.nombre).localeCompare(String(b.nombre)));

function renderMeds() {
  const ms = meds();
  return `
    <div class="acciones top"><button class="btn" data-act="newMed">+ Agregar medicamento</button></div>
    ${ms.length ? ms.map(m => `
      <div class="card med ${m.suspendido ? 'susp' : ''}">
        <div class="mh"><h3>💊 ${esc(m.nombre)}</h3>${m.suspendido ? '<span class="tag">Suspendido</span>' : ''}</div>
        ${m.dosis ? `<p><b>Dosis:</b> ${esc(m.dosis)}</p>` : ''}
        ${m.horario ? `<p><b>🕒 Horario:</b> ${esc(m.horario)}</p>` : ''}
        ${m.motivo ? `<p><b>Para:</b> ${esc(m.motivo)}</p>` : ''}
        ${m.notas ? `<p class="muted">${nl(m.notas)}</p>` : ''}
        <div class="row-end"><button class="btn sec sm" data-act="editMed" data-k="${esc(m.key)}">Editar</button><button class="btn sec sm danger" data-act="delMed" data-k="${esc(m.key)}">Eliminar</button></div>
      </div>`).join('')
    : '<div class="card center muted">Todavía no hay medicamentos. Agrégalos cuando tengas la historia clínica o la fórmula.</div>'}`;
}

function medForm(m = {}) {
  const campo = (k, l, ph = '') => `<label>${l}<input name="${k}" value="${esc(m[k])}" placeholder="${ph}"></label>`;
  openModal(`<h2>${m.key ? 'Editar' : 'Nuevo'} medicamento</h2>
    <form data-form="med">
      <input type="hidden" name="key" value="${esc(m.key || '')}">
      <label>Nombre *<input name="nombre" value="${esc(m.nombre)}" required placeholder="Ej: Losartán"></label>
      ${campo('dosis', 'Dosis', 'Ej: 50 mg, 1 tableta')}
      ${campo('horario', 'Horario', 'Ej: 8 am y 8 pm')}
      ${campo('motivo', '¿Para qué es?', 'Ej: presión alta')}
      <label>Notas<textarea name="notas" rows="2" placeholder="Ej: con comida">${esc(m.notas)}</textarea></label>
      <label class="check"><input type="checkbox" name="suspendido" ${m.suspendido ? 'checked' : ''}> Suspendido (ya no lo toma)</label>
      <div class="row-end"><button type="button" class="btn sec" data-act="closeModal">Cancelar</button><button class="btn">Guardar</button></div>
    </form>`);
}

// ================== Novedades (bitácora) ==================
function renderBitacora() {
  const todas = byPrefix('nota:').sort((a, b) => b[0].localeCompare(a[0]));
  const notas = todas.slice(0, state.notasMax);
  return `
    <form class="card" data-form="nota">
      <h2>📝 Novedades</h2>
      <p class="muted">Cómo pasó el turno, signos vitales, lo que dijo el médico, qué hace falta…</p>
      <textarea name="texto" rows="4" data-draft placeholder="Ej: Durmió bien. Presión 130/80. Desayunó completo. El médico dice que…">${esc(state.draft)}</textarea>
      <div class="row-end"><button class="btn">Guardar nota</button></div>
    </form>
    ${notas.length ? notas.map(([k, n]) => `
      <div class="card nota">
        <div class="nh"><b>${esc(n.autor || 'Alguien')}</b><span class="muted">${fmtFecha(n.fecha)}</span>
          <button class="ic del" data-act="delNota" data-k="${esc(k)}" aria-label="Borrar">🗑</button></div>
        <p>${nl(n.texto)}</p>
      </div>`).join('') : '<p class="muted center">Todavía no hay novedades.</p>'}
    ${todas.length > notas.length ? '<button class="btn sec full" data-act="moreNotas">Ver más</button>' : ''}`;
}

// ================== Eventos ==================
document.addEventListener('click', e => {
  if (e.target.id === 'modal') return closeModal();
  const b = e.target.closest('[data-act]');
  if (!b) return;
  const ds = b.dataset;
  switch (ds.act) {
    case 'tab': state.tab = ds.tab; ls.set('tab', ds.tab); state.editFicha = false; render(); scrollTo(0, 0); break;
    case 'prev': state.weekStart = addDays(state.weekStart, -7); render(); break;
    case 'next': state.weekStart = addDays(state.weekStart, 7); render(); break;
    case 'today': state.weekStart = mondayOf(new Date()); render(); break;
    case 'turno': pickTurno(ds.f, ds.fr); break;
    case 'pick': closeModal(); save(`turno:${ds.f}:${ds.fr}`, ds.c ? { c: ds.c } : null); break;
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
    case 'delMed': if (confirm('¿Eliminar este medicamento? (Si ya no lo toma, mejor márcalo como suspendido)')) save(ds.k, null); break;
    case 'delNota': if (confirm('¿Borrar esta nota?')) save(ds.k, null); break;
    case 'moreNotas': state.notasMax += 30; render(); break;
  }
});

document.addEventListener('input', e => {
  if (e.target.matches('[data-draft]')) state.draft = e.target.value;
});

document.addEventListener('submit', async e => {
  const f = e.target.closest('form[data-form]');
  if (!f) return;
  e.preventDefault();
  const data = Object.fromEntries(new FormData(f));
  switch (f.dataset.form) {
    case 'pin':
      ls.set('pin', data.pin.trim());
      $('#app').innerHTML = '<p class="cargando">Entrando…</p>';
      start();
      break;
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
      toast('✅ Ficha guardada');
      break;
    case 'med': {
      const key = data.key || 'med:' + Date.now();
      const m = { nombre: data.nombre.trim(), dosis: data.dosis, horario: data.horario, motivo: data.motivo, notas: data.notas, suspendido: data.suspendido === 'on' };
      closeModal();
      save(key, m);
      break;
    }
    case 'nota': {
      const texto = (data.texto || '').trim();
      if (!texto) return;
      state.draft = '';
      save('nota:' + Date.now() + '-' + Math.random().toString(36).slice(2, 6), { fecha: new Date().toISOString(), autor: meName(), texto });
      toast('✅ Nota guardada');
      break;
    }
  }
});

// ================== Inicio ==================
async function start() {
  if (REMOTE) {
    const c = ls.get('cache');
    if (c) try { state.kv = new Map(JSON.parse(c).map(r => [r.key, r.value])); } catch (_) {}
    if (!ls.get('pin')) return renderLogin();
  }
  render();
  try { await loadAll(); render(); }
  catch (e) { handleErr(e, 'Sin conexión. Mostrando los últimos datos guardados.'); if (e.pin) return; }
  askMe();
  if (!started) {
    started = true;
    setInterval(() => { if (document.visibilityState === 'visible') refresh(); }, 20000);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') refresh(); });
  }
}

start();
})();
