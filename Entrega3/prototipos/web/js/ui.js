/* Interfaz: enrutador, barra superior, menú, diálogos, avisos y componentes comunes. */
'use strict';

T.views = {};
T.routes = [];
T.ui = {}; // estado de pantalla en memoria (pestañas, filtros, selección)
T.acts = T.acts || {}; // acciones globales

T.route = (path, view, role = 'OPERATIVO', menu = null) => {
  const keys = [];
  const re = new RegExp('^' + path.replace(/:(\w+)/g, (m, k) => { keys.push(k); return '([^/]+)'; }) + '$');
  T.routes.push({ path, re, keys, view, role, menu });
};
T.go = (h) => { if (location.hash === h) T.render(); else location.hash = h; };

/* Temporizadores ligados a la pantalla: se cancelan al cambiar de ruta. */
T._timers = {};
T.timer = (key, fn, ms) => { clearTimeout(T._timers[key]); T._timers[key] = setTimeout(() => { delete T._timers[key]; fn(); }, ms); };
T.clearTimers = () => { Object.values(T._timers).forEach(clearTimeout); T._timers = {}; };

/* ---------- Menú ---------- */
T.MENU = [
  { items: [['daily', 'Trabajo diario', '#/trabajo'], ['clients', 'Clientes', '#/clientes'], ['invoices', 'Facturas', '#/facturas'], ['payments', 'Cobros y conciliación', '#/cobros'], ['incidents', 'Incidencias', '#/incidencias'], ['reports', 'Informes', '#/informes']] },
  { sec: 'Administración', role: 'ADMIN', items: [['approvals', 'Aprobaciones', '#/aprobaciones'], ['dashboard', 'Panel financiero', '#/dashboard'], ['objectives', 'Objetivos y costes', '#/objetivos'], ['alerts', 'Alertas', '#/alertas'], ['templates', 'Plantillas', '#/plantillas'], ['users', 'Usuarios', '#/usuarios'], ['monitor', 'Monitorización', '#/monitorizacion']] },
  { sec: 'Sistema', role: 'SUPERADMIN', items: [['audit', 'Auditoría', '#/auditoria'], ['config', 'Configuración', '#/configuracion']] },
];
// Color de cada sección del menú (tinte suave en reposo, sólido cuando está activa).
T.TILE = { daily: '#2563eb', clients: '#16a34a', invoices: '#4f46e5', payments: '#0d9488', incidents: '#d97706', reports: '#db2777', approvals: '#059669', dashboard: '#0284c7', objectives: '#dc2626', alerts: '#ea580c', templates: '#0891b2', users: '#7c3aed', monitor: '#9333ea', audit: '#475569', config: '#52525b' };
T.TABBAR = [['daily', 'Hoy', '#/trabajo'], ['clients', 'Clientes', '#/clientes'], ['invoices', 'Facturas', '#/facturas'], ['payments', 'Cobros', '#/cobros']];
// Iconos de trazo uniforme en rejilla de 24 px (basados en Lucide, licencia ISC).
T.ICONS = {
  daily: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
  clients: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  invoices: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M16 13H8"/><path d="M16 17H8"/><path d="M10 9H8"/>',
  payments: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
  incidents: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
  reports: '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
  approvals: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/>',
  dashboard: '<path d="M21.21 15.89A10 10 0 1 1 8 2.83"/><path d="M22 12A10 10 0 0 0 12 2v10z"/>',
  objectives: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
  alerts: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  templates: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="m16 11 2 2 4-4"/>',
  monitor: '<path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"/>',
  audit: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
  config: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
  menu: '<path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h16"/>',
  more: '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
  help: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
  close: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  star: '<path d="M11.53 2.3a.53.53 0 0 1 .95 0l2.31 4.68a2.12 2.12 0 0 0 1.6 1.16l5.16.76a.53.53 0 0 1 .3.9l-3.74 3.64a2.12 2.12 0 0 0-.61 1.88l.88 5.14a.53.53 0 0 1-.77.56l-4.62-2.43a2.12 2.12 0 0 0-1.97 0L6.4 21.02a.53.53 0 0 1-.77-.56l.88-5.14a2.12 2.12 0 0 0-.61-1.88L2.16 9.8a.53.53 0 0 1 .29-.9l5.16-.76a2.12 2.12 0 0 0 1.6-1.16z"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
  print: '<path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6"/><rect x="6" y="14" width="12" height="8" rx="1"/>',
  chevron: '<path d="m9 18 6-6-6-6"/>',
};
T.icon = (n, cls = '') => '<svg class="ic ' + cls + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + (T.ICONS[n] || '') + '</svg>';
T.tile = (k) => '<span class="tile" style="--c:' + (T.TILE[k] || '#52525b') + '">' + T.icon(k) + '</span>';

T.menuBadges = () => {
  const me = T.me();
  return {
    incidents: T.db.incidents.filter((i) => i.responsable === me.id && ['ABIERTA', 'EN_CURSO'].includes(i.estado)).length,
    approvals: T.isAdmin(me) ? T.db.approvals.filter((a) => T.allowedActions(a, me).length).length : 0,
    payments: T.db.movements.filter((m) => ['PENDIENTE_CONCILIACION', 'DIFERENCIA_PENDIENTE'].includes(m.estado) && (T.isAdmin(me) || T.canTouchMov(m, me))).length,
  };
};

T.shell = () => {
  const me = T.me();
  return `
  <a class="skip" href="#main" data-act="skip">Saltar al contenido</a>
  <header class="top">
    <button class="iconbtn only-mobile" data-act="toggleNav" aria-label="Abrir menú" aria-controls="side" aria-expanded="false">${T.icon('menu')}</button>
    <a class="brand" href="#/trabajo" aria-label="TurbineH, ir a Trabajo diario"><span class="brand-mark" aria-hidden="true"><i></i><i></i><i></i></span><span class="brand-name">Turbine<b>H</b></span></a>
    <div class="gsearch">
      ${T.icon('search', 'sico')}
      <input id="gsearch" type="search" autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="gresults" aria-label="Búsqueda global: clientes, NIF, contactos, correos, facturas e incidencias" placeholder="Buscar cliente, NIF, contacto, correo o nº de factura">
      <kbd aria-hidden="true">Ctrl K</kbd>
      <div id="gresults" class="gresults glass" role="listbox" aria-label="Resultados de búsqueda" hidden></div>
      <div id="gstatus" class="sr" role="status" aria-live="polite"></div>
    </div>
    <div class="topr">
      <button class="iconbtn" data-act="help" aria-label="Ayuda" title="Ayuda">${T.icon('help')}</button>
      <a class="avisos" href="#/notificaciones" id="avisos" aria-label="Avisos">${T.icon('bell')}<span class="hide-sm">Avisos</span><b id="avisos-n"></b></a>
      <span class="tsep hide-sm" aria-hidden="true"></span>
      <div class="usermenu">
        <button class="user" data-act="userMenu" aria-expanded="false" aria-controls="userdrop" id="userbtn" aria-label="Cuenta de ${T.esc(me.name)}">
          <span class="av" aria-hidden="true">${T.initials(me.name)}</span>
          <span class="un hide-sm"><b>${T.esc(me.name)}</b><small>${T.ROLES[me.role]}</small></span>
          ${T.icon('down', 'hide-sm')}
        </button>
        <div class="dropdown glass" id="userdrop" hidden>
          <div class="dd-head"><span class="av lg" aria-hidden="true">${T.initials(me.name)}</span><div><b>${T.esc(me.name)}</b><small>${T.esc(me.email)}</small><span class="badge">${T.ROLES[me.role]}</span></div></div>
          <a href="#/notificaciones/preferencias">Preferencias de avisos</a>
          <button data-act="help">Ayuda y fecha de la demostración</button>
          <button data-act="switchUser">Cambiar de usuario</button>
          <button data-act="resetDemo">Restablecer datos de demostración</button>
          <button class="danger" data-act="logout">${T.icon('logout')} Cerrar sesión</button>
        </div>
      </div>
      <button class="logout hide-sm" data-act="logout" aria-label="Cerrar sesión">${T.icon('logout')}<span>Cerrar sesión</span></button>
    </div>
  </header>
  <nav class="side" id="side" aria-label="Menú principal"></nav>
  <div class="scrim" data-act="closeNav" aria-hidden="true"></div>
  <main class="main" id="main" tabindex="-1"></main>
  <nav class="tabbar" id="tabbar" aria-label="Accesos rápidos"></nav>`;
};

T.renderSide = (active) => {
  const me = T.me();
  const b = T.menuBadges();
  const groups = T.MENU.filter((g) => !g.role || T.rank(me.role) >= T.rank(g.role));
  document.getElementById('side').innerHTML = groups.map((g) =>
    (g.sec ? '<div class="sec">' + g.sec + '</div>' : '') + '<div class="group">' +
    g.items.map(([k, label, href]) => `<a href="${href}" class="${k === active ? 'act' : ''}" ${k === active ? 'aria-current="page"' : ''} title="${label}">${T.tile(k)}<span class="lbl">${label}</span>${b[k] ? '<b class="cnt"><span class="sr">, </span>' + b[k] + '<span class="sr"> pendientes</span></b>' : ''}</a>`).join('') + '</div>'
  ).join('') +
    '<div class="side-foot"><div class="side-user only-mobile-block"><span class="av" aria-hidden="true">' + T.initials(me.name) + '</span><div><b>' + T.esc(me.name) + '</b><small>' + T.ROLES[me.role] + '</small></div></div>' +
    '<button class="btn d only-mobile-flex side-logout" data-act="logout">' + T.icon('logout') + ' Cerrar sesión</button>' +
    '<div class="demo-date"><span class="dot" aria-hidden="true"></span>Demostración · ' + T.dmy(T.TODAY) + '</div></div>';
  const inTab = T.TABBAR.some(([k]) => k === active);
  document.getElementById('tabbar').innerHTML = T.TABBAR.map(([k, l, h]) => `<a href="${h}" class="${k === active ? 'act' : ''}" ${k === active ? 'aria-current="page"' : ''}>${T.icon(k)}<span>${l}</span>${b[k] ? '<b>' + b[k] + '</b>' : ''}</a>`).join('') +
    `<button type="button" class="${inTab ? '' : 'act'}" data-act="toggleNav" aria-controls="side" aria-expanded="false">${T.icon('more')}<span>Más</span></button>`;
  const n = T.unread();
  const el = document.getElementById('avisos-n');
  el.textContent = n || '';
  el.hidden = !n;
  document.getElementById('avisos').setAttribute('aria-label', 'Avisos' + (n ? ', ' + n + ' sin leer' : ''));
  document.getElementById('avisos').classList.toggle('on', active === 'notifications');
  T.syncNavInert();
};

/* ---------- Render ---------- */
T.current = null;
T._firstRender = true;
T.render = () => {
  const hash = location.hash || '#/';
  const app = document.getElementById('app');
  T.closeModal(true);
  T.clearTimers();
  const me = T.me();
  const publicView = /^#\/(login|recuperar|nueva-clave|activar)/.test(hash);
  if (!me) {
    if (T.db.session) T.db.session = null;
    if (!publicView) { location.replace('#/login'); return; }
    T.unbindSearch();
    document.body.classList.remove('app', 'nav-open');
    document.body.classList.add('auth');
    app.innerHTML = '';
    delete app.dataset.user;
    T.mountView(app, hash);
    T.focusTitle();
    return;
  }
  if (publicView || hash === '#/' || hash === '#') { location.replace('#/trabajo'); return; }
  if (!document.body.classList.contains('app') || !document.getElementById('main') || app.dataset.user !== me.id) {
    document.body.classList.remove('auth');
    document.body.classList.add('app');
    app.dataset.user = me.id;
    app.innerHTML = T.shell();
    T.bindSearch();
  }
  T.setNav(false, true);
  window.scrollTo(0, 0);
  T.mountView(document.getElementById('main'), hash);
  T.focusTitle();
};
// Tras navegar, el foco va al título de la nueva pantalla (no en la primera carga).
T.focusTitle = () => {
  if (T._firstRender) { T._firstRender = false; return; }
  const h = document.querySelector('#main h1, #app h1');
  if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
};
T.mountView = (root, hash) => {
  const me = T.me();
  let match = null;
  const params = {};
  try {
    for (const r of T.routes) {
      const m = hash.match(r.re);
      if (m) { r.keys.forEach((k, i) => (params[k] = decodeURIComponent(m[i + 1]))); match = r; break; }
    }
  } catch (e) { match = null; }
  if (!match) { T.current = null; root.innerHTML = T.empty('Página no encontrada', 'La dirección ' + T.esc(hash) + ' no existe.', '<a class="btn" href="#/trabajo">Ir a Trabajo diario</a>'); if (me) T.renderSide(''); return; }
  if (me && T.rank(me.role) < T.rank(match.role)) {
    T.current = null;
    root.innerHTML = T.empty('Sin permiso', 'Esta pantalla está disponible solo para el perfil ' + T.ROLES[match.role] + '.', '<a class="btn" href="#/trabajo">Volver</a>');
    T.renderSide('');
    return;
  }
  const v = T.views[match.view];
  T.current = { view: v, params, root, hash, menu: match.menu || v.menu };
  try {
    root.innerHTML = v.render(params);
    T.enhance(root);
    if (me) {
      T.renderSide(T.current.menu);
      const h1 = root.querySelector('h1');
      document.title = (h1 ? h1.textContent.trim() + ' · ' : '') + 'TurbineH';
    }
    if (v.mount) v.mount(root, params);
  } catch (e) {
    console.error(e);
    root.innerHTML = T.empty('Algo ha fallado', T.esc(e.message), '<a class="btn" href="#/trabajo">Volver</a>');
  }
};
// Vuelve a pintar la pantalla actual conservando el desplazamiento y el elemento con el foco.
T.refresh = () => {
  if (!T.current) return T.render();
  const y = window.scrollY;
  const key = T.focusKey(document.activeElement);
  T.mountView(T.current.root, location.hash);
  window.scrollTo(0, y);
  T.restoreFocus(key);
};
T.focusKey = (el) => {
  if (!el || el === document.body || !T.current || !T.current.root.contains(el)) return null;
  const sel = [];
  ['act', 'change', 'input', 'id', 'k', 'i'].forEach((k) => { if (el.dataset[k] !== undefined) sel.push('[data-' + k + '="' + CSS.escape(el.dataset[k]) + '"]'); });
  if (el.name) sel.push('[name="' + CSS.escape(el.name) + '"]');
  if (!sel.length && el.id) sel.push('#' + CSS.escape(el.id));
  return sel.length ? { sel: el.tagName.toLowerCase() + sel.join(''), pos: el.selectionStart } : null;
};
T.restoreFocus = (key) => {
  if (!key) return;
  const el = T.current && T.current.root.querySelector(key.sel);
  if (!el) return;
  el.focus({ preventScroll: true });
  try { if (key.pos != null && el.setSelectionRange) el.setSelectionRange(key.pos, key.pos); } catch (e) { /* sin selección */ }
};

/* ---------- Mejoras tras pintar: tablas adaptables, pestañas accesibles ---------- */
T.enhance = (root) => {
  T.labelTables(root);
  T.fitTables(root);
  root.querySelectorAll('[role=tablist]').forEach((tl, n) => {
    if (tl.dataset.enh) return;
    tl.dataset.enh = '1';
    const tabs = [...tl.querySelectorAll('[role=tab]')];
    const pid = (root.id || 'r') + '-tabpanel-' + n;
    const active = tabs.find((t) => t.getAttribute('aria-selected') === 'true') || tabs[0];
    tabs.forEach((t, i) => { t.id = t.id || pid + '-t' + i; t.setAttribute('aria-controls', pid); t.tabIndex = t === active ? 0 : -1; });
    // El contenido que sigue a la lista de pestañas pasa a ser su panel.
    const panel = document.createElement('div');
    panel.id = pid; panel.setAttribute('role', 'tabpanel'); panel.setAttribute('aria-labelledby', active.id); panel.className = 'tabpanel';
    while (tl.nextSibling) panel.appendChild(tl.nextSibling);
    tl.after(panel);
  });
};
// Si una tabla no cabe en su contenedor (o la pantalla es estrecha), se muestra como tarjetas apiladas.
T.mqNarrow = window.matchMedia('(max-width: 700px)');
T.fitTables = (root = document) => {
  root.querySelectorAll('.tw:not(.keep)').forEach((tw) => {
    if (T.mqNarrow.matches) { tw.classList.add('stack'); return; }
    tw.classList.remove('stack');
    const t = tw.querySelector('table');
    if (t && t.scrollWidth > tw.clientWidth + 2) tw.classList.add('stack');
  });
};
window.addEventListener('resize', () => T.timer('fit', () => T.fitTables(), 120));
T.labelTables = (root) => {
  root.querySelectorAll('.tw table').forEach((t) => {
    const heads = [...t.querySelectorAll('thead th')].map((th) => (th.querySelector('input') ? '' : th.textContent.trim().replace(/^★$/, '')));
    t.querySelectorAll('tbody tr, tfoot tr').forEach((tr) => {
      [...tr.children].forEach((td, i) => {
        if (td.hasAttribute('data-label')) return;
        const lbl = heads[i] || '';
        td.setAttribute('data-label', lbl);
        if (td.querySelector('.btn,button') && (!lbl || /^Acci/.test(lbl))) td.classList.add('cell-acts');
      });
    });
  });
};

/* ---------- Delegación de eventos ---------- */
T.modalStack = [];
const findActs = (el) => {
  const modal = el.closest('.modal');
  if (modal) { const m = T.modalStack.find((x) => x.el === modal); if (m) return m.acts; }
  return (T.current && T.current.view && T.current.view.acts) || {};
};
const dispatch = (type, ev) => {
  const attr = type === 'click' ? 'act' : type;
  const el = ev.target.closest('[data-' + attr + ']');
  if (!el) return;
  if (el.disabled || el.getAttribute('aria-disabled') === 'true') return;
  const name = el.dataset[attr];
  const acts = findActs(el);
  const fn = acts[name] || T.acts[name];
  if (fn) {
    if (type === 'click' || type === 'submit') ev.preventDefault();
    try { fn(el, ev); } catch (e) { console.error(e); T.toast(e.message || 'No se ha podido completar la acción.', 'err'); }
  }
};
document.addEventListener('click', (ev) => {
  if (!ev.target.closest('.usermenu')) T.closeUserMenu();
  if (!ev.target.closest('.gsearch')) T.closeSearch();
  if (ev.target.closest('.side a') && document.body.classList.contains('nav-open')) T.setNav(false, true);
  dispatch('click', ev);
});
document.addEventListener('change', (ev) => dispatch('change', ev));
document.addEventListener('input', (ev) => dispatch('input', ev));
document.addEventListener('submit', (ev) => dispatch('submit', ev));
document.addEventListener('keydown', (ev) => {
  if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'k') {
    if (T.modalStack.length) return; // con un diálogo abierto no se salta al fondo
    const s = document.getElementById('gsearch');
    if (s) { ev.preventDefault(); s.focus(); s.select(); }
  }
  if (ev.key === 'Escape') {
    // Esc cierra solo la capa superior
    if (T.modalStack.length) { ev.preventDefault(); T.closeModal(); return; }
    const d = document.getElementById('userdrop');
    if (d && !d.hidden) { T.closeUserMenu(); document.getElementById('userbtn').focus(); return; }
    const g = document.getElementById('gresults');
    if (g && !g.hidden) { T.closeSearch(); return; }
    if (document.body.classList.contains('nav-open')) { T.setNav(false); return; }
  }
  // Pestañas: flechas, Inicio y Fin
  const tab = ev.target.closest && ev.target.closest('[role=tab]');
  if (tab && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(ev.key)) {
    const tabs = [...tab.parentElement.querySelectorAll('[role=tab]')];
    let i = tabs.indexOf(tab);
    i = ev.key === 'Home' ? 0 : ev.key === 'End' ? tabs.length - 1 : (i + (ev.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
    ev.preventDefault();
    tabs[i].click();
    setTimeout(() => { const t = document.querySelector('[role=tab][data-k="' + tabs[i].dataset.k + '"]'); if (t) t.focus(); }, 0);
  }
  // Elementos no nativos con role=button: Intro y Espacio
  if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches && ev.target.matches('[role=button][data-act]:not(button)')) { ev.preventDefault(); ev.target.click(); }
});
window.addEventListener('hashchange', T.render);

/* ---------- Menú lateral (cajón en móvil) ---------- */
T.mqNav = window.matchMedia('(max-width: 900px)');
T.syncNavInert = () => {
  const side = document.getElementById('side');
  if (!side) return;
  side.inert = T.mqNav.matches && !document.body.classList.contains('nav-open');
};
T.setNav = (open, silent) => {
  const was = document.body.classList.contains('nav-open');
  document.body.classList.toggle('nav-open', open);
  document.querySelectorAll('[data-act=toggleNav]').forEach((b) => { b.setAttribute('aria-expanded', String(open)); });
  const tb = document.querySelector('.top [data-act=toggleNav]');
  if (tb) tb.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
  const main = document.getElementById('main');
  if (main) main.inert = open && T.mqNav.matches;
  T.syncNavInert();
  if (open && !was) { const a = document.querySelector('#side a'); if (a) a.focus(); }
  if (!open && was && !silent) { const b = document.querySelector('.top [data-act=toggleNav]'); if (b && b.offsetParent) b.focus(); }
};
if (T.mqNav.addEventListener) T.mqNav.addEventListener('change', () => { if (!T.mqNav.matches) T.setNav(false, true); else T.syncNavInert(); });

/* ---------- Acciones globales ---------- */
T.acts.skip = () => document.getElementById('main').focus();
T.acts.toggleNav = () => T.setNav(!document.body.classList.contains('nav-open'));
T.acts.closeNav = () => T.setNav(false);
T.acts.userMenu = (el) => {
  const d = document.getElementById('userdrop');
  const open = d.hidden;
  d.hidden = !open;
  el.setAttribute('aria-expanded', String(open));
  if (open) d.querySelector('a,button').focus();
};
T.closeUserMenu = () => {
  const d = document.getElementById('userdrop');
  if (d && !d.hidden) { d.hidden = true; document.getElementById('userbtn').setAttribute('aria-expanded', 'false'); }
};
T.acts.logout = () => {
  const me = T.me();
  if (me) T.audit('Cerrar sesión', 'Usuario ' + me.email, '', []);
  T.db.session = null;
  T.save();
  T.ui = {};
  location.hash = '#/login';
  if (me) T.toast('Sesión cerrada. Hasta pronto, ' + me.name.split(' ')[0] + '.');
};
T.acts.switchUser = () => { T.db.session = null; T.save(); T.ui = {}; location.hash = '#/login'; };
T.acts.resetDemo = () => { T.closeUserMenu(); T.confirm({
  title: 'Restablecer datos de demostración',
  text: 'Se borrarán los cambios hechos en este navegador y se cargarán de nuevo los datos de los bocetos. Tu sesión y el registro de auditoría se conservan.',
  ok: 'Restablecer datos', danger: true,
  onOk: () => { T.reset(); T.ui = {}; T.render(); T.toast('Datos de demostración restablecidos.'); },
}); };
T.acts.help = () => {
  T.closeUserMenu();
  T.modal({
    title: 'Ayuda',
    body: `<div class="help">
      <h3>Atajos</h3>
      <p><kbd>Ctrl</kbd> + <kbd>K</kbd> (o <kbd>⌘</kbd> + <kbd>K</kbd>) abre el buscador global. Usa las flechas y <kbd>Intro</kbd> para abrir un resultado. <kbd>Esc</kbd> cierra el diálogo o menú abierto.</p>
      <h3>Perfiles</h3>
      <ul><li><b>Usuario operativo</b>: trabaja con sus clientes asignados.</li><li><b>Administrador</b>: además decide aprobaciones y gestiona usuarios, plantillas, alertas y objetivos.</li><li><b>Superadministrador</b>: además consulta la auditoría y cambia la configuración del sistema.</li></ul>
      <h3>Fecha de la demostración</h3>
      <p>Hoy es el <b>${T.longDate(T.TODAY)} de ${T.TODAY.slice(0, 4)}</b>. Al avanzar la fecha se ejecutan las tareas de cada día: generación mensual de facturas (día 1), recordatorios, pausas y tarifas programadas, y alertas.</p>
      <div class="row">${T.field({ label: 'Avanzar hasta', name: 'hasta', type: 'date', value: T.addDays(T.TODAY, 1), attrs: ' min="' + T.addDays(T.TODAY, 1) + '"' }).replace('class="f "', 'class="f" style="margin:0;min-width:200px"')}
        <button class="btn" style="margin-top:24px" data-act="advance">Avanzar fecha</button></div>
      <p class="small">Los datos se guardan solo en este navegador. Los correos, PDF e integraciones se simulan.</p>
    </div>`,
    foot: '<button class="btn" data-act="resetDemo">Restablecer datos</button><button class="btn p" data-act="close">Entendido</button>',
    initial: '.m-foot .btn.p',
    acts: {
      advance(b) {
        const i = b.closest('.modal').querySelector('[name=hasta]');
        if (!i.value || i.value <= T.TODAY) return T.fieldError(i, 'Elige una fecha posterior a hoy.');
        if (T.daysBetween(T.TODAY, i.value) > 400) return T.fieldError(i, 'Como máximo, 400 días.');
        const before = T.db.invoices.length, notif = T.db.notifications.length;
        T.advanceTo(i.value);
        T.closeModal();
        T.render();
        T.toast('Fecha avanzada al ' + T.dmy(T.TODAY) + ': ' + (T.db.invoices.length - before) + ' facturas nuevas y ' + (T.db.notifications.length - notif) + ' avisos.');
      },
    },
  });
};

/* ---------- Buscador global (combobox accesible) ---------- */
T.search = (q) => {
  const n = T.norm(q.trim());
  if (n.length < 2) return [];
  const out = [];
  T.visibleClients().forEach((c) => {
    const hayC = [c.comercial, c.razon, c.nif].map(T.norm).join(' ');
    if (hayC.includes(n)) out.push({ g: 'Clientes', label: c.comercial, sub: (c.nif || 'sin NIF') + ' · ' + T.uname(c.responsable), href: '#/clientes/' + c.id });
    c.contacts.forEach((ct) => {
      if ((T.norm(ct.nombre) + ' ' + T.norm(ct.correo)).includes(n)) out.push({ g: 'Contactos', label: ct.nombre + ' · ' + ct.correo, sub: c.comercial, href: '#/clientes/' + c.id + '/contactos' });
    });
  });
  T.visibleInvoices().forEach((i) => {
    if (i.numero && T.norm(i.numero).includes(n.replace(/\s/g, ''))) out.push({ g: 'Facturas', label: i.numero, sub: T.cname(i.clientId) + ' · ' + T.money(T.totals(i).total) + ' EUR · ' + (T.LABEL[T.invState(i)] || T.invState(i)), href: '#/facturas/' + i.id });
  });
  T.db.incidents.forEach((i) => {
    if (T.canSeeIncident(i) && (T.norm(i.id) + ' ' + T.norm(i.titulo)).includes(n)) out.push({ g: 'Incidencias', label: i.id + ' · ' + i.titulo, sub: T.cname(i.clientId), href: '#/incidencias/' + i.id });
  });
  return out.slice(0, 12);
};
T._search = { sel: -1, items: [] };
T.unbindSearch = () => { if (T._mqPh && T.mqNav.removeEventListener) T.mqNav.removeEventListener('change', T._mqPh); T._mqPh = null; };
T.bindSearch = () => {
  T.unbindSearch();
  const input = document.getElementById('gsearch');
  const box = document.getElementById('gresults');
  const status = document.getElementById('gstatus');
  const st = T._search;
  st.sel = -1; st.items = [];
  T._mqPh = () => { input.placeholder = T.mqNav.matches ? 'Buscar…' : 'Buscar cliente, NIF, contacto, correo o nº de factura'; };
  T._mqPh();
  if (T.mqNav.addEventListener) T.mqNav.addEventListener('change', T._mqPh);
  const sync = () => {
    box.querySelectorAll('[role=option]').forEach((a, i) => { a.classList.toggle('sel', i === st.sel); a.setAttribute('aria-selected', String(i === st.sel)); });
    if (st.sel >= 0) { input.setAttribute('aria-activedescendant', 'gr-' + st.sel); const el = document.getElementById('gr-' + st.sel); if (el) el.scrollIntoView({ block: 'nearest' }); }
    else input.removeAttribute('aria-activedescendant');
  };
  const paint = () => {
    const q = input.value;
    if (q.trim().length < 2) { T.closeSearch(); return; }
    st.items = T.search(q);
    st.sel = st.items.length ? 0 : -1;
    let g = '';
    box.innerHTML = st.items.length ? st.items.map((r, i) => {
      const head = r.g !== g ? '<div class="gr-h" role="presentation">' + r.g + '</div>' : '';
      g = r.g;
      return head + `<a href="${r.href}" role="option" id="gr-${i}" tabindex="-1" aria-selected="false"><b>${T.esc(r.label)}</b><small>${T.esc(r.sub)}</small></a>`;
    }).join('') : '<div class="gr-empty" role="presentation">Sin resultados para «' + T.esc(q) + '»' + (T.isAdmin() ? '' : '. Solo se buscan tus clientes asignados.') + '</div>';
    box.hidden = false;
    input.setAttribute('aria-expanded', String(!!st.items.length));
    status.textContent = st.items.length ? st.items.length + ' resultados' : 'Sin resultados';
    sync();
  };
  const move = (d) => { if (!st.items.length) return; st.sel = (st.sel + d + st.items.length) % st.items.length; sync(); };
  input.addEventListener('input', paint);
  input.addEventListener('focus', () => { if (input.value.trim().length >= 2) paint(); });
  input.addEventListener('keydown', (e) => {
    const open = !box.hidden && st.items.length > 0;
    if (e.key === 'ArrowDown') { e.preventDefault(); if (!open) paint(); else move(1); }
    else if (e.key === 'ArrowUp' && open) { e.preventDefault(); move(-1); }
    else if (e.key === 'Enter' && open && st.sel >= 0 && st.items[st.sel]) { e.preventDefault(); const h = st.items[st.sel].href; input.value = ''; T.closeSearch(); input.blur(); T.go(h); }
  });
  box.addEventListener('click', (e) => { if (e.target.closest('a')) { input.value = ''; T.closeSearch(); } });
};
T.closeSearch = () => {
  const box = document.getElementById('gresults');
  if (!box) return;
  T._search.sel = -1; T._search.items = [];
  box.hidden = true;
  box.innerHTML = '';
  const input = document.getElementById('gsearch');
  input.setAttribute('aria-expanded', 'false');
  input.removeAttribute('aria-activedescendant');
};

/* ---------- Diálogos (hojas inferiores en móvil) ---------- */
// T.modal({title, body, foot, acts, wide, onMount, initial}) -> {el, close}
T.modal = (o) => {
  const n = T.modalStack.length;
  const wrap = document.createElement('div');
  wrap.className = 'overlay';
  wrap.innerHTML = `<div class="modal ${o.wide ? 'wide' : ''} ${o.cls || ''}" role="${o.alert ? 'alertdialog' : 'dialog'}" aria-modal="true" aria-labelledby="mt-${n}">
    <div class="grabber" aria-hidden="true"></div>
    <div class="m-head"><h2 id="mt-${n}" tabindex="-1">${o.title}</h2><button class="iconbtn" data-act="close" aria-label="Cerrar">${T.icon('close')}</button></div>
    <div class="m-body">${o.body || ''}</div>
    ${o.foot !== false ? '<div class="m-foot">' + (o.foot || '<button class="btn p" data-act="close">Cerrar</button>') + '</div>' : ''}
  </div>`;
  document.body.appendChild(wrap);
  const el = wrap.querySelector('.modal');
  const entry = { wrap, el, prevFocus: document.activeElement, acts: { close: () => T.closeModal(), ...(o.acts || {}) } };
  // El fondo (y los diálogos de debajo) quedan inertes mientras este está abierto.
  const app = document.getElementById('app');
  if (app) app.inert = true;
  T.modalStack.forEach((m) => { m.wrap.inert = true; });
  T.modalStack.push(entry);
  document.body.classList.add('modal-open');
  wrap.addEventListener('mousedown', (e) => { if (e.target === wrap) T.closeModal(); });
  if (o.onMount) o.onMount(el);
  T.enhance(el);
  const first = (o.initial && el.querySelector(o.initial)) || el.querySelector('[autofocus]') ||
    el.querySelector('.m-body input:not([type=hidden]):not([disabled]),.m-body select:not([disabled]),.m-body textarea') ||
    el.querySelector('.m-foot .btn.p') || el.querySelector('.m-foot .btn') || el.querySelector('h2');
  if (first) first.focus();
  return { el, close: () => T.closeModal() };
};
T.closeModal = (all) => {
  do {
    const m = T.modalStack.pop();
    if (!m) break;
    m.wrap.remove();
    const top = T.modalStack[T.modalStack.length - 1];
    if (top) top.wrap.inert = false;
    if (!T.modalStack.length) { const app = document.getElementById('app'); if (app) app.inert = false; }
    if (!all && m.prevFocus && document.contains(m.prevFocus)) m.prevFocus.focus({ preventScroll: true });
  } while (all);
  if (!T.modalStack.length) {
    const app = document.getElementById('app'); if (app) app.inert = false;
    document.body.classList.remove('modal-open');
  }
};
// Confirmación: el foco empieza en «Cancelar» si la acción es destructiva.
T.confirm = (o) => T.modal({
  title: o.title,
  alert: !!o.danger,
  body: '<p>' + o.text + '</p>' + (o.reason ? T.field({ label: o.reason, name: 'motivo', type: 'textarea', req: true }) : ''),
  foot: '<button class="btn" data-act="close" data-cancel>Cancelar</button><button class="btn ' + (o.danger ? 'dp' : 'p') + '" data-act="ok">' + (o.ok || 'Confirmar') + '</button>',
  initial: o.reason ? '[name=motivo]' : o.danger ? '[data-cancel]' : '.m-foot .btn.p',
  acts: {
    ok: (el) => {
      const m = el.closest('.modal');
      let motivo = '';
      if (o.reason) {
        const t = m.querySelector('[name=motivo]');
        motivo = t.value.trim();
        if (!motivo) return T.fieldError(t, 'Indica el motivo.');
      }
      T.closeModal();
      o.onOk(motivo);
    },
  },
});

/* ---------- Vista de impresión en la propia página (sin ventanas emergentes) ---------- */
T.printView = (title, html) => {
  T.modal({
    title,
    wide: true,
    cls: 'print-modal',
    body: '<div class="print-area">' + html + '</div>',
    foot: '<button class="btn" data-act="close">Cerrar</button><button class="btn p" data-act="print">' + T.icon('print') + ' Imprimir o guardar en PDF</button>',
    initial: '.m-foot .btn.p',
    acts: { print: () => { document.body.classList.add('printing'); window.print(); setTimeout(() => document.body.classList.remove('printing'), 500); } },
  });
};
window.addEventListener('afterprint', () => document.body.classList.remove('printing'));

/* ---------- Avisos emergentes (banner tipo iOS) ---------- */
T.toast = (msg, type = 'ok') => {
  if (type === 'ok' && T._saveError && Date.now() - T._saveError < 2000) return; // no anunciar éxito si no se ha guardado
  let host = document.getElementById('toasts');
  if (!host) { host = document.createElement('div'); host.id = 'toasts'; host.setAttribute('role', 'status'); host.setAttribute('aria-live', 'polite'); document.body.appendChild(host); }
  const t = document.createElement('div');
  t.className = 'toast ' + type;
  t.textContent = msg;
  host.appendChild(t);
  const ms = type === 'err' ? 6500 : 3800;
  setTimeout(() => t.classList.add('out'), ms);
  setTimeout(() => t.remove(), ms + 500);
};

/* ---------- Componentes ---------- */
T.STATE_CLASS = {
  VENCIDA: 'e', REBOTADA: 'e', ERROR: 'e', RECHAZADA: 'e', ALTA: 'e', ANULADA: 'm', INCOBRABLE: 'e', DESACTIVADO: 'm', BAJA: 'm', SIN_DESTINATARIO: 'e', DEUDA_CANCELADA: 'm', EXPIRADO: 'm', EXCLUIDA: 'm', RETIRADA: 'm',
  PENDIENTE: 'w', PENDIENTE_ACTIVACION: 'w', PENDIENTE_CONCILIACION: 'w', BORRADOR: 'm', RETENIDA: 'w', ESCALADA: 'w', INFO_SOLICITADA: 'w', DUPLICADO: 'w', DATOS_INCOMPLETOS: 'w', MEDIA: 'w', EN_CURSO: 'i', INVITADO: 'i', PAUSADA: 'w', DIFERENCIA_PENDIENTE: 'w', ABIERTA: 'e', REINTENTO: 'w', EN_COLA: 'i', COMPLETADA_CON_AVISOS: 'w', BAJA_PRIO: 'm',
  PAGADA: 'ok', CONCILIADO: 'ok', APROBADA: 'ok', APROBADA_CON_CONDICION: 'ok', ENTREGADA: 'ok', ACTIVO: 'ok', ACTIVA: 'ok', VALIDA: 'ok', COMPLETADA: 'ok', RESUELTA: 'ok', CERRADA: 'm',
  ENVIADA: 'i', EMITIDA: 'i', PARCIALMENTE_CONCILIADA: 'i', RECTIFICATIVA: 'i',
};
T.LABEL = { PARCIALMENTE_CONCILIADA: 'COBRO PARCIAL', PENDIENTE_ACTIVACION: 'PENDIENTE DE ACTIVACIÓN', PENDIENTE_CONCILIACION: 'PENDIENTE DE CONCILIAR', DATOS_INCOMPLETOS: 'DATOS INCOMPLETOS', APROBADA_CON_CONDICION: 'APROBADA CON CONDICIÓN', INFO_SOLICITADA: 'INFORMACIÓN SOLICITADA', DIFERENCIA_PENDIENTE: 'DIFERENCIA PENDIENTE', EN_CURSO: 'EN CURSO', SIN_DESTINATARIO: 'SIN DESTINATARIO', EN_COLA: 'EN COLA', DEUDA_CANCELADA: 'DEUDA CANCELADA', VALIDA: 'VÁLIDA', COMPLETADA_CON_AVISOS: 'COMPLETADA CON AVISOS' };
T.stateText = (s) => { const t = (T.LABEL[s] || String(s).replace(/_/g, ' ')).toLowerCase(); return t.charAt(0).toUpperCase() + t.slice(1); };
T.badge = (s, extra = '') => '<span class="badge ' + (T.STATE_CLASS[s] || '') + ' ' + extra + '">' + T.esc(T.stateText(s)) + '</span>';
T.tag = (s) => '<span class="tag">' + T.esc(s) + '</span>';

T.empty = (title, text = '', action = '') => '<div class="empty"><h1 tabindex="-1">' + title + '</h1><p>' + text + '</p>' + action + '</div>';

T.head = (title, acts = '', crumb = '', sub = '') => `
  ${crumb ? '<nav class="crumb" aria-label="Ruta">' + crumb + '</nav>' : ''}
  <div class="ht ${sub ? 'has-sub' : ''}"><h1 tabindex="-1">${title}</h1>${acts ? '<div class="acts">' + acts + '</div>' : ''}</div>
  ${sub ? '<div class="sub">' + (sub.includes('class="meta"') ? sub : '<div class="meta">' + sub + '</div>') + '</div>' : ''}`;

// Campo de formulario con etiqueta, ayuda y error enlazados (aria-describedby).
T._fid = 0;
T.field = (o) => {
  const id = o.id || 'f-' + (o.name || 'x') + '-' + ++T._fid;
  const req = o.req ? ' required aria-required="true"' : '';
  const val = o.value ?? '';
  const hid = id + '-h', mid = id + '-m';
  const desc = ' aria-describedby="' + (o.hint ? hid + ' ' : '') + mid + '"';
  const ev = o.on ? (['select', 'date', 'month', 'switch', 'checkbox'].includes(o.type) ? ' data-change="' + o.on + '"' : ' data-input="' + o.on + '"') : '';
  if (o.type === 'switch') {
    return `<div class="f sw-row ${o.cls || ''}"><label for="${id}">${o.label}</label><input id="${id}" name="${o.name}" type="checkbox" role="switch" class="sw" ${o.value ? 'checked' : ''}${o.dis ? ' disabled' : ''}${desc}${ev}>${o.hint ? '<div class="hint" id="' + hid + '">' + o.hint + '</div>' : ''}<div class="msg" id="${mid}" aria-live="polite"></div></div>`;
  }
  let input;
  if (o.type === 'select') {
    input = `<select id="${id}" name="${o.name}"${req}${o.dis ? ' disabled' : ''}${desc}${ev}>${o.options.map((op) => {
      const [v, l] = Array.isArray(op) ? op : [op, op];
      return '<option value="' + T.esc(v) + '"' + (String(v) === String(val) ? ' selected' : '') + '>' + T.esc(l) + '</option>';
    }).join('')}</select>`;
  } else if (o.type === 'textarea') {
    input = `<textarea id="${id}" name="${o.name}" rows="${o.rows || 3}"${req}${o.ph ? ' placeholder="' + T.esc(o.ph) + '"' : ''}${desc}${ev}${o.attrs || ''}>${T.esc(val)}</textarea>`;
  } else {
    input = `<input id="${id}" name="${o.name}" type="${o.type || 'text'}" value="${T.esc(val)}"${req}${o.ph ? ' placeholder="' + T.esc(o.ph) + '"' : ''}${o.dis ? ' disabled' : ''}${o.attrs || ''}${desc}${ev}>`;
  }
  return `<div class="f ${o.cls || ''}"><label for="${id}"${o.req ? ' class="req"' : ''}>${o.label}</label>${input}${o.hint ? '<div class="hint" id="' + hid + '">' + o.hint + '</div>' : ''}<div class="msg" id="${mid}" aria-live="polite"></div></div>`;
};
// Marca un campo con error. Si el campo no tiene contenedor .f (por ejemplo, dentro de una tabla), crea el mensaje al lado.
T.fieldError = (input, msg) => {
  let box = input.closest('.f') && input.closest('.f').querySelector('.msg');
  if (!box) {
    box = input.parentElement.querySelector('.msg.inline');
    if (!box) {
      box = document.createElement('div');
      box.className = 'msg inline';
      box.id = (input.id || input.name || 'x') + '-err-' + ++T._fid;
      box.setAttribute('aria-live', 'polite');
      input.after(box);
      input.setAttribute('aria-describedby', ((input.getAttribute('aria-describedby') || '') + ' ' + box.id).trim());
    }
  }
  if (input.closest('.f')) input.closest('.f').classList.add('err');
  input.classList.add('is-err');
  box.textContent = msg;
  input.setAttribute('aria-invalid', 'true');
  input.focus();
  return false;
};
T.clearErrors = (root) => {
  root.querySelectorAll('.f.err').forEach((f) => f.classList.remove('err'));
  root.querySelectorAll('.msg').forEach((m) => { m.textContent = ''; });
  root.querySelectorAll('[aria-invalid]').forEach((i) => { i.removeAttribute('aria-invalid'); i.classList.remove('is-err'); });
};
T.formData = (root) => {
  const o = {};
  root.querySelectorAll('input[name],select[name],textarea[name]').forEach((i) => {
    if (i.type === 'checkbox') o[i.name] = i.checked;
    else if (i.type === 'radio') { if (i.checked) o[i.name] = i.value; }
    else o[i.name] = i.value;
  });
  return o;
};

// Pestañas: control segmentado al estilo iOS. El panel se crea en T.enhance.
T.tabs = (items, active, act = 'tab', label = 'Secciones') => '<div class="tabs" role="tablist" aria-label="' + label + '">' + items.map(([k, l, n]) =>
  `<button role="tab" type="button" aria-selected="${k === active}" class="${k === active ? 'on' : ''}" data-act="${act}" data-k="${k}">${l}${n !== undefined ? ' <span class="tcount">' + n + '</span>' : ''}</button>`).join('') + '</div>';

// Indicador. opts: {act, k, expanded, controls} lo convierte en botón que despliega un detalle.
T.kpi = (label, value, sub = '', cls = '', opts = null) => {
  const inner = `<span class="k-l">${label}</span><span class="k-v">${value}</span>${sub ? '<span class="k-s">' + sub + '</span>' : ''}`;
  if (opts && opts.act) return `<button type="button" class="kpi ${cls}" data-act="${opts.act}" data-k="${opts.k || ''}" aria-expanded="${!!opts.expanded}" ${opts.controls ? 'aria-controls="' + opts.controls + '"' : ''}>${inner}</button>`;
  return `<div class="kpi ${cls}">${inner}</div>`;
};

T.table = (cols, rows, empty = 'No hay elementos.', cls = '') => rows.length
  ? '<div class="tw ' + cls + '"><table><thead><tr>' + cols.map((c) => '<th scope="col"' + (c.r ? ' class="r"' : '') + '>' + c.h + '</th>').join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>'
  : '<div class="tempty">' + empty + '</div>';

T.clientLink = (cid) => '<a href="#/clientes/' + cid + '">' + T.esc(T.cname(cid)) + '</a>';
T.invLink = (inv) => (inv ? '<a class="inv nowrap" href="#/facturas/' + inv.id + '">' + T.esc(T.invLabel(inv)) + '</a>' : '<span class="muted">(eliminada)</span>');
