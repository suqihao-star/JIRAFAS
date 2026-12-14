/*
 * Capa de presentación · núcleo de la interfaz: enrutador, barra superior, menú por perfil, diálogos, avisos y componentes.
 * Adaptado del prototipo (prototipos/web/js/ui.js). Diferencia clave: aquí no hay datos ni reglas;
 * todo lo que se muestra o se cambia pasa por las fachadas (V.F.*). Las vistas solo pintan y recogen datos.
 */
(function () {
  'use strict';
  const V = (window.V = window.V || {});
  V.vistas = {};
  V.rutas = [];
  V.ui = {}; // estado de pantalla en memoria (pestañas, filtros, selección): no son datos del negocio

  /* ---------------------------------------------------------------- formato (solo presentación) */
  V.esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  V.dm = (iso) => (iso ? iso.slice(8, 10) + '/' + iso.slice(5, 7) : '');
  V.dmy = (iso) => (iso ? iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4) : '');
  V.dmyHm = (ts) => (ts ? V.dmy(ts) + (ts.length > 10 ? ' ' + ts.slice(11, 16) : '') : '');
  V.MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  V.DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  V.fechaLarga = (iso) => { const d = new Date(iso + 'T00:00:00Z'); return V.DIAS[d.getUTCDay()] + ' ' + d.getUTCDate() + ' de ' + V.MESES[d.getUTCMonth()]; };
  V.mes = (ym) => (ym ? V.MESES[Number(ym.slice(5, 7)) - 1].replace(/^./, (c) => c.toUpperCase()) + ' ' + ym.slice(0, 4) : '');
  V.iniciales = (n) => String(n || '?').split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  /** Dinero → texto. El importe ya viene calculado del dominio (clase Dinero, céntimos enteros). */
  V.din = (d, moneda = false) => (d ? (moneda ? d.conMoneda() : d.formatear()) : '—');
  V.texto = (s) => { const t = String(s || '').toLowerCase().replace(/_/g, ' '); return t.charAt(0).toUpperCase() + t.slice(1); };

  V.descargar = (nombre, contenido, mime = 'text/plain;charset=utf-8') => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([contenido], { type: mime }));
    a.download = nombre;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  };

  /* ---------------------------------------------------------------- llamadas a las fachadas */
  /**
   * Ejecuta una operación de una fachada. Los errores de negocio se muestran junto al campo (si lo indican)
   * o como aviso; «Sin permiso» llega de la fachada, no de la vista (NFR-07).
   */
  V.ejecutar = (fn, raiz) => {
    try { return { ok: true, valor: fn() }; } catch (e) {
      const Tb = window.Turbine;
      if (e instanceof Tb.ErrorNegocio || e instanceof Tb.ErrorPermiso) {
        const campo = e.campo && raiz && raiz.querySelector('[name="' + e.campo + '"]');
        if (campo) V.errorCampo(campo, e.message); else V.aviso(e.message, 'err');
      } else { console.error(e); V.aviso('Error inesperado: ' + e.message, 'err'); }
      return { ok: false, error: e };
    }
  };
  /** Igual que ejecutar, pero para operaciones que devuelven ResultadoOperacion. */
  V.resultado = (fn, raiz, exito) => {
    const r = V.ejecutar(fn, raiz);
    if (!r.ok) return false;
    const v = r.valor;
    if (v && v.correcto === false) { V.aviso(v.causa, 'err'); return false; }
    if (exito !== false) V.aviso((v && v.causa) || exito || 'Hecho.');
    return v || true;
  };

  /* ---------------------------------------------------------------- rutas */
  V.ruta = (patron, vista, codigo) => {
    const claves = [];
    const re = new RegExp('^' + patron.replace(/:(\w+)/g, (m, k) => { claves.push(k); return '([^/]+)'; }) + '$');
    V.rutas.push({ patron, re, claves, vista, codigo });
  };
  V.ir = (h) => { if (location.hash === h) V.pintar(); else location.hash = h; };
  V.usuario = () => V.F.sesion.usuarioActual();

  /* ---------------------------------------------------------------- iconos (Lucide, ISC) */
  V.TILE = { daily: '#2563eb', clients: '#16a34a', invoices: '#4f46e5', payments: '#0d9488', incidents: '#d97706', reports: '#db2777', approvals: '#059669', dashboard: '#0284c7', objectives: '#dc2626', alerts: '#ea580c', templates: '#0891b2', users: '#7c3aed', bulk: '#65a30d', monitor: '#9333ea', audit: '#475569', config: '#52525b' };
  V.ICONOS = {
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
    bulk: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    monitor: '<path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"/>',
    audit: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
    config: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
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
  V.icono = (n, cls = '') => '<svg class="ic ' + cls + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + (V.ICONOS[n] || '') + '</svg>';
  V.tile = (k) => '<span class="tile" style="--c:' + (V.TILE[k] || '#52525b') + '">' + V.icono(k) + '</span>';
  V.TABBAR = [['daily', 'Hoy', '#/trabajo'], ['clients', 'Clientes', '#/clientes'], ['invoices', 'Facturas', '#/facturas'], ['payments', 'Cobros', '#/cobros']];

  /* ---------------------------------------------------------------- estructura */
  V.estructura = () => {
    const u = V.usuario();
    return `
  <a class="skip" href="#main" data-act="skip">Saltar al contenido</a>
  <header class="top">
    <button class="iconbtn only-mobile" data-act="toggleNav" aria-label="Abrir menú" aria-controls="side" aria-expanded="false">${V.icono('menu')}</button>
    <a class="brand" href="#/trabajo" aria-label="TurbineH, ir a Trabajo diario"><span class="brand-mark" aria-hidden="true"><i></i><i></i><i></i></span><span class="brand-name">Turbine<b>H</b></span></a>
    <div class="gsearch">
      ${V.icono('search', 'sico')}
      <input id="gsearch" type="search" autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="gresults" aria-label="Búsqueda global" placeholder="Buscar cliente, NIF, contacto, correo o nº de factura">
      <kbd aria-hidden="true">Ctrl K</kbd>
      <div id="gresults" class="gresults glass" role="listbox" aria-label="Resultados de búsqueda" hidden></div>
    </div>
    <div class="topr">
      <button class="iconbtn" data-act="ayuda" aria-label="Ayuda" title="Ayuda">${V.icono('help')}</button>
      <a class="avisos" href="#/notificaciones" id="avisos" aria-label="Avisos">${V.icono('bell')}<span class="hide-sm">Avisos</span><b id="avisos-n"></b></a>
      <span class="tsep hide-sm" aria-hidden="true"></span>
      <div class="usermenu">
        <button class="user" data-act="menuUsuario" aria-expanded="false" aria-controls="userdrop" id="userbtn">
          <span class="av" aria-hidden="true">${V.iniciales(u.nombre)}</span>
          <span class="un hide-sm"><b>${V.esc(u.nombre)}</b><small>${u.rol}</small></span>${V.icono('down', 'hide-sm')}
        </button>
        <div class="dropdown glass" id="userdrop" hidden>
          <div class="dd-head"><span class="av lg" aria-hidden="true">${V.iniciales(u.nombre)}</span><div><b>${V.esc(u.nombre)}</b><small>${V.esc(u.correoCorporativo)}</small><span class="badge">${u.rol}</span></div></div>
          <a href="#/notificaciones/preferencias">Preferencias de avisos</a>
          <button data-act="ayuda">Ayuda y fecha de la demostración</button>
          <button data-act="cambiarUsuario">Cambiar de usuario</button>
          <button data-act="restablecer">Restablecer datos de demostración</button>
          <button class="danger" data-act="salir">${V.icono('logout')} Cerrar sesión</button>
        </div>
      </div>
      <button class="logout hide-sm" data-act="salir" aria-label="Cerrar sesión">${V.icono('logout')}<span>Cerrar sesión</span></button>
    </div>
  </header>
  <nav class="side" id="side" aria-label="Menú principal"></nav>
  <div class="scrim" data-act="closeNav" aria-hidden="true"></div>
  <main class="main" id="main" tabindex="-1"></main>
  <nav class="tabbar" id="tabbar" aria-label="Accesos rápidos"></nav>`;
  };

  /** Menú lateral: lo decide FachadaSesion.menu() según el perfil (los grupos y pantallas que puede ver). */
  V.pintarMenu = (activa) => {
    const u = V.usuario();
    const c = V.F.seguimiento.contadores();
    const insignias = { incidents: c.incidencias, approvals: c.aprobaciones, payments: c.cobros };
    document.getElementById('side').innerHTML = V.F.sesion.menu().map((g) =>
      (g.nombre !== 'Operación' ? '<div class="sec">' + g.nombre + '</div>' : '') + '<div class="group">' +
      g.pantallas.map((p) => {
        const et = p.etiqueta || p.nombre, on = p.clave === activa;
        return `<a href="${p.ruta}" class="${on ? 'act' : ''}" ${on ? 'aria-current="page"' : ''} title="${p.codigo} · ${et}">${V.tile(p.clave)}<span class="lbl">${et}</span>${insignias[p.clave] ? '<b class="cnt">' + insignias[p.clave] + '<span class="sr"> pendientes</span></b>' : ''}</a>`;
      }).join('') + '</div>').join('') +
      '<div class="side-foot"><div class="side-user only-mobile-block"><span class="av" aria-hidden="true">' + V.iniciales(u.nombre) + '</span><div><b>' + V.esc(u.nombre) + '</b><small>' + u.rol + '</small></div></div>' +
      '<button class="btn d only-mobile-flex side-logout" data-act="salir">' + V.icono('logout') + ' Cerrar sesión</button>' +
      '<div class="demo-date"><span class="dot" aria-hidden="true"></span>Demostración · ' + V.dmy(V.F.sesion.fechaTrabajo()) + '</div></div>';
    const enTab = V.TABBAR.some(([k]) => k === activa);
    document.getElementById('tabbar').innerHTML = V.TABBAR.map(([k, l, h]) => `<a href="${h}" class="${k === activa ? 'act' : ''}">${V.icono(k)}<span>${l}</span>${insignias[k] ? '<b>' + insignias[k] + '</b>' : ''}</a>`).join('') +
      `<button type="button" class="${enTab ? '' : 'act'}" data-act="toggleNav" aria-controls="side" aria-expanded="false">${V.icono('more')}<span>Más</span></button>`;
    const el = document.getElementById('avisos-n');
    el.textContent = c.avisos || ''; el.hidden = !c.avisos;
    document.getElementById('avisos').classList.toggle('on', activa === 'notifications');
  };

  /* ---------------------------------------------------------------- pintado */
  V.actual = null;
  V.pintar = () => {
    const hash = location.hash || '#/';
    const app = document.getElementById('app');
    V.cerrarDialogo(true);
    const u = V.usuario();
    const publica = /^#\/(login|recuperar|nueva-clave|activar)/.test(hash);
    if (!u) {
      if (!publica) { location.replace('#/login'); return; }
      document.body.classList.remove('app', 'nav-open'); document.body.classList.add('auth');
      app.innerHTML = ''; delete app.dataset.user;
      V.montar(app, hash);
      return;
    }
    if (publica || hash === '#/' || hash === '#') { location.replace('#/trabajo'); return; }
    if (!document.getElementById('main') || app.dataset.user !== u.id) {
      document.body.classList.remove('auth'); document.body.classList.add('app');
      app.dataset.user = u.id;
      app.innerHTML = V.estructura();
      V.enlazarBusqueda();
    }
    V.menuMovil(false);
    window.scrollTo(0, 0);
    V.montar(document.getElementById('main'), hash);
  };
  V.montar = (raiz, hash) => {
    const u = V.usuario();
    let ruta = null; const params = {};
    for (const r of V.rutas) { const m = hash.split('?')[0].match(r.re); if (m) { r.claves.forEach((k, i) => (params[k] = decodeURIComponent(m[i + 1]))); ruta = r; break; } }
    if (!ruta) { raiz.innerHTML = V.vacio('Página no encontrada', 'La dirección ' + V.esc(hash) + ' no existe.', '<a class="btn" href="#/trabajo">Ir a Trabajo diario</a>'); if (u) V.pintarMenu(''); return; }
    const pantalla = V.F.sesion.pantalla(ruta.codigo);
    if (u && !V.F.sesion.puedeVerPantalla(ruta.codigo)) {
      raiz.innerHTML = V.vacio('Sin permiso', pantalla.codigo + ' · ' + pantalla.nombre + ' no está disponible para el perfil ' + u.rol + '.', '<a class="btn" href="#/trabajo">Volver</a>');
      V.pintarMenu(''); return;
    }
    const v = V.vistas[ruta.vista];
    V.actual = { vista: v, params, raiz, hash, pantalla };
    try {
      raiz.innerHTML = v.render(params);
      raiz.dataset.pantalla = ruta.codigo;
      V.mejorar(raiz);
      if (u) {
        V.pintarMenu(v.menu || pantalla.clave);
        const h1 = raiz.querySelector('h1');
        document.title = pantalla.codigo + ' · ' + (h1 ? h1.textContent.trim() : pantalla.nombre) + ' · TurbineH';
      }
      if (v.mount) v.mount(raiz, params);
    } catch (e) {
      if (e instanceof window.Turbine.ErrorPermiso || e instanceof window.Turbine.ErrorNegocio) raiz.innerHTML = V.vacio(e instanceof window.Turbine.ErrorPermiso ? 'Sin permiso' : 'No disponible', V.esc(e.message), '<a class="btn" href="#/trabajo">Volver</a>');
      else { console.error(e); raiz.innerHTML = V.vacio('Algo ha fallado', V.esc(e.message), '<a class="btn" href="#/trabajo">Volver</a>'); }
      if (u) V.pintarMenu('');
    }
  };
  V.refrescar = () => {
    if (!V.actual) return V.pintar();
    const y = window.scrollY;
    V.montar(V.actual.raiz, location.hash);
    window.scrollTo(0, y);
  };

  V.mejorar = (raiz) => {
    raiz.querySelectorAll('.tw table').forEach((t) => {
      const heads = [...t.querySelectorAll('thead th')].map((th) => (th.querySelector('input') ? '' : th.textContent.trim()));
      t.querySelectorAll('tbody tr').forEach((tr) => [...tr.children].forEach((td, i) => { if (!td.hasAttribute('data-label')) td.setAttribute('data-label', heads[i] || ''); }));
    });
    V.ajustarTablas(raiz);
    raiz.querySelectorAll('[role=tablist]').forEach((tl, n) => {
      if (tl.dataset.enh) return;
      tl.dataset.enh = '1';
      const pid = (raiz.id || 'r') + '-tp-' + n;
      const panel = document.createElement('div');
      panel.id = pid; panel.setAttribute('role', 'tabpanel'); panel.className = 'tabpanel';
      while (tl.nextSibling) panel.appendChild(tl.nextSibling);
      tl.after(panel);
    });
  };
  V.mqEstrecha = window.matchMedia('(max-width: 700px)');
  V.ajustarTablas = (raiz = document) => raiz.querySelectorAll('.tw:not(.keep)').forEach((tw) => {
    if (V.mqEstrecha.matches) { tw.classList.add('stack'); return; }
    tw.classList.remove('stack');
    const t = tw.querySelector('table');
    if (t && t.scrollWidth > tw.clientWidth + 2) tw.classList.add('stack');
  });
  window.addEventListener('resize', () => { clearTimeout(V._rt); V._rt = setTimeout(() => V.ajustarTablas(), 120); });

  /* ---------------------------------------------------------------- eventos delegados (data-act, data-change, data-input, data-submit) */
  V.pila = [];
  const acciones = (el) => {
    const modal = el.closest('.modal');
    if (modal) { const m = V.pila.find((x) => x.el === modal); if (m) return m.acts; }
    return (V.actual && V.actual.vista && V.actual.vista.acts) || {};
  };
  V.acts = {};
  const despachar = (tipo, ev) => {
    const attr = tipo === 'click' ? 'act' : tipo;
    const el = ev.target.closest('[data-' + attr + ']');
    if (!el || el.disabled) return;
    const fn = acciones(el)[el.dataset[attr]] || V.acts[el.dataset[attr]];
    if (fn) {
      if (tipo === 'click' || tipo === 'submit') ev.preventDefault();
      try { fn(el, ev); } catch (e) { console.error(e); V.aviso(e.message || 'No se ha podido completar la acción.', 'err'); }
    }
  };
  document.addEventListener('click', (ev) => {
    if (!ev.target.closest('.usermenu')) V.cerrarMenuUsuario();
    if (!ev.target.closest('.gsearch')) V.cerrarBusqueda();
    if (ev.target.closest('.side a') && document.body.classList.contains('nav-open')) V.menuMovil(false);
    despachar('click', ev);
  });
  ['change', 'input', 'submit'].forEach((t) => document.addEventListener(t, (ev) => despachar(t, ev)));
  document.addEventListener('keydown', (ev) => {
    if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'k') { const s = document.getElementById('gsearch'); if (s && !V.pila.length) { ev.preventDefault(); s.focus(); s.select(); } }
    if (ev.key === 'Escape') {
      if (V.pila.length) { ev.preventDefault(); V.cerrarDialogo(); return; }
      V.cerrarMenuUsuario(); V.cerrarBusqueda();
      if (document.body.classList.contains('nav-open')) V.menuMovil(false);
    }
  });
  window.addEventListener('hashchange', V.pintar);

  V.mqNav = window.matchMedia('(max-width: 900px)');
  V.menuMovil = (abrir) => {
    document.body.classList.toggle('nav-open', abrir);
    document.querySelectorAll('[data-act=toggleNav]').forEach((b) => b.setAttribute('aria-expanded', String(abrir)));
    const side = document.getElementById('side');
    if (side) side.inert = V.mqNav.matches && !abrir;
  };

  /* ---------------------------------------------------------------- acciones globales */
  V.acts.skip = () => document.getElementById('main').focus();
  V.acts.toggleNav = () => V.menuMovil(!document.body.classList.contains('nav-open'));
  V.acts.closeNav = () => V.menuMovil(false);
  V.acts.menuUsuario = (el) => { const d = document.getElementById('userdrop'); d.hidden = !d.hidden; el.setAttribute('aria-expanded', String(!d.hidden)); };
  V.cerrarMenuUsuario = () => { const d = document.getElementById('userdrop'); if (d && !d.hidden) { d.hidden = true; document.getElementById('userbtn').setAttribute('aria-expanded', 'false'); } };
  V.acts.salir = () => { const u = V.usuario(); V.F.sesion.cerrarSesion(); V.ui = {}; location.hash = '#/login'; if (u) V.aviso('Sesión cerrada. Hasta pronto, ' + u.nombre.split(' ')[0] + '.'); };
  V.acts.cambiarUsuario = () => { V.F.sesion.cerrarSesion(); V.ui = {}; location.hash = '#/login'; };
  V.acts.restablecer = () => { V.cerrarMenuUsuario(); V.confirmar({
    titulo: 'Restablecer datos de demostración', texto: 'Se borran los cambios hechos en este navegador y se cargan de nuevo los datos de los bocetos. Tu sesión se conserva.', ok: 'Restablecer datos', peligro: true,
    alAceptar: () => { V.F.sesion.restablecerDemostracion(); V.ui = {}; V.pintar(); V.aviso('Datos de demostración restablecidos.'); },
  }); };
  V.acts.ayuda = () => {
    V.cerrarMenuUsuario();
    const hoy = V.F.sesion.fechaTrabajo();
    V.dialogo({
      titulo: 'Ayuda',
      cuerpo: `<div class="help">
        <h3>Perfiles</h3>
        <ul><li><b>Usuario operativo</b>: trabaja con sus clientes asignados.</li><li><b>Administrador</b>: además decide aprobaciones y gestiona usuarios, plantillas, alertas, objetivos y acciones masivas.</li><li><b>Superadministrador</b>: además consulta la auditoría y cambia la configuración del sistema.</li></ul>
        <p class="small">El menú depende del perfil, pero el permiso real lo comprueba cada fachada: una operación no permitida responde «Sin permiso» aunque se llame directamente.</p>
        <h3>Fecha de la demostración</h3>
        <p>Hoy es el <b>${V.fechaLarga(hoy)} de ${hoy.slice(0, 4)}</b>. Al avanzar la fecha, el Planificador del sistema ejecuta las tareas de cada día: generación mensual (día 1), recordatorios, consulta de pagos, alertas y copia de seguridad.</p>
        <div class="row">${V.campo({ label: 'Avanzar hasta', name: 'fecha', type: 'date', value: '', cls: 'grow' })}<button class="btn" style="margin-top:24px" data-act="avanzar">Avanzar fecha</button></div>
        <p class="small">Los datos se guardan solo en este navegador. Stripe, Revolut y el proveedor de correo se simulan.</p></div>`,
      pie: '<button class="btn" data-act="restablecer">Restablecer datos</button><button class="btn p" data-act="close">Entendido</button>',
      acts: {
        avanzar(b) {
          const m = b.closest('.modal');
          const r = V.ejecutar(() => V.F.sesion.avanzarFecha(m.querySelector('[name=fecha]').value), m);
          if (!r.ok) return;
          V.cerrarDialogo(); V.pintar();
          V.aviso('Fecha avanzada al ' + V.dmy(r.valor.hoy) + ': ' + r.valor.facturasNuevas + ' facturas nuevas y ' + r.valor.avisosNuevos + ' avisos.');
        },
      },
    });
  };

  /* ---------------------------------------------------------------- buscador global (FachadaClientes.busquedaGlobal) */
  V.enlazarBusqueda = () => {
    const input = document.getElementById('gsearch'), caja = document.getElementById('gresults');
    let sel = -1, items = [];
    const pintar = () => {
      const q = input.value;
      if (q.trim().length < 2) return V.cerrarBusqueda();
      items = V.F.clientes.busquedaGlobal(q); sel = items.length ? 0 : -1;
      let g = '';
      caja.innerHTML = items.length ? items.map((r, i) => { const h = r.grupo !== g ? '<div class="gr-h" role="presentation">' + r.grupo + '</div>' : ''; g = r.grupo; return h + `<a href="${r.ruta}" role="option" id="gr-${i}" class="${i === sel ? 'sel' : ''}"><b>${V.esc(r.texto)}</b><small>${V.esc(r.detalle)}</small></a>`; }).join('')
        : '<div class="gr-empty">Sin resultados para «' + V.esc(q) + '»' + (V.usuario().rango > 1 ? '' : '. Solo se buscan tus clientes asignados.') + '</div>';
      caja.hidden = false; input.setAttribute('aria-expanded', 'true');
    };
    const mover = (d) => { if (!items.length) return; sel = (sel + d + items.length) % items.length; caja.querySelectorAll('[role=option]').forEach((a, i) => a.classList.toggle('sel', i === sel)); };
    input.addEventListener('input', pintar);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); mover(1); } else if (e.key === 'ArrowUp') { e.preventDefault(); mover(-1); }
      else if (e.key === 'Enter' && items[sel]) { e.preventDefault(); const h = items[sel].ruta; input.value = ''; V.cerrarBusqueda(); V.ir(h); }
    });
    caja.addEventListener('click', (e) => { if (e.target.closest('a')) { input.value = ''; V.cerrarBusqueda(); } });
  };
  V.cerrarBusqueda = () => { const c = document.getElementById('gresults'); if (c) { c.hidden = true; c.innerHTML = ''; document.getElementById('gsearch').setAttribute('aria-expanded', 'false'); } };

  /* ---------------------------------------------------------------- diálogos */
  V.dialogo = (o) => {
    const n = V.pila.length;
    const wrap = document.createElement('div');
    wrap.className = 'overlay';
    wrap.innerHTML = `<div class="modal ${o.ancho ? 'wide' : ''} ${o.cls || ''}" role="dialog" aria-modal="true" aria-labelledby="mt-${n}">
      <div class="grabber" aria-hidden="true"></div>
      <div class="m-head"><h2 id="mt-${n}" tabindex="-1">${o.titulo}</h2><button class="iconbtn" data-act="close" aria-label="Cerrar">${V.icono('close')}</button></div>
      <div class="m-body">${o.cuerpo || ''}</div>
      ${o.pie !== false ? '<div class="m-foot">' + (o.pie || '<button class="btn p" data-act="close">Cerrar</button>') + '</div>' : ''}</div>`;
    document.body.appendChild(wrap);
    const el = wrap.querySelector('.modal');
    const app = document.getElementById('app'); if (app) app.inert = true;
    V.pila.forEach((m) => { m.wrap.inert = true; });
    V.pila.push({ wrap, el, prev: document.activeElement, acts: { close: () => V.cerrarDialogo(), ...(o.acts || {}) } });
    document.body.classList.add('modal-open');
    wrap.addEventListener('mousedown', (e) => { if (e.target === wrap) V.cerrarDialogo(); });
    if (o.alMontar) o.alMontar(el);
    V.mejorar(el);
    const primero = el.querySelector('.m-body input:not([type=hidden]):not([disabled]),.m-body select,.m-body textarea') || el.querySelector('.m-foot .btn.p') || el.querySelector('h2');
    if (primero) primero.focus();
    return el;
  };
  V.cerrarDialogo = (todos) => {
    do {
      const m = V.pila.pop(); if (!m) break;
      m.wrap.remove();
      const arriba = V.pila[V.pila.length - 1]; if (arriba) arriba.wrap.inert = false;
      if (!todos && m.prev && document.contains(m.prev)) m.prev.focus({ preventScroll: true });
    } while (todos);
    if (!V.pila.length) { const app = document.getElementById('app'); if (app) app.inert = false; document.body.classList.remove('modal-open'); }
  };
  /** Confirmación; con «motivo» pide un texto obligatorio. */
  V.confirmar = (o) => V.dialogo({
    titulo: o.titulo,
    cuerpo: '<p>' + o.texto + '</p>' + (o.motivo ? V.campo({ label: o.motivo, name: 'motivo', type: 'textarea', req: true }) : '') + (o.extra || ''),
    pie: '<button class="btn" data-act="close">Cancelar</button><button class="btn ' + (o.peligro ? 'dp' : 'p') + '" data-act="ok">' + (o.ok || 'Confirmar') + '</button>',
    acts: {
      ok: (el) => {
        const m = el.closest('.modal');
        const datos = V.datos(m);
        if (o.motivo && !String(datos.motivo || '').trim()) return V.errorCampo(m.querySelector('[name=motivo]'), 'Indica el motivo.');
        if (o.alAceptar(datos.motivo || '', datos, m) === false) return;
        V.cerrarDialogo();
      },
    },
  });
  V.vistaImpresion = (titulo, html) => V.dialogo({
    titulo, ancho: true, cls: 'print-modal', cuerpo: '<div class="print-area">' + html + '</div>',
    pie: '<button class="btn" data-act="close">Cerrar</button><button class="btn p" data-act="imprimir">' + V.icono('print') + ' Imprimir o guardar en PDF</button>',
    acts: { imprimir: () => { document.body.classList.add('printing'); window.print(); setTimeout(() => document.body.classList.remove('printing'), 500); } },
  });

  V.aviso = (msg, tipo = 'ok') => {
    let host = document.getElementById('toasts');
    if (!host) { host = document.createElement('div'); host.id = 'toasts'; host.setAttribute('role', 'status'); host.setAttribute('aria-live', 'polite'); document.body.appendChild(host); }
    const t = document.createElement('div');
    t.className = 'toast ' + tipo; t.textContent = msg;
    host.appendChild(t);
    const ms = tipo === 'err' ? 6500 : 3800;
    setTimeout(() => t.classList.add('out'), ms);
    setTimeout(() => t.remove(), ms + 500);
  };

  /* ---------------------------------------------------------------- componentes */
  V.CLASE_ESTADO = {
    VENCIDA: 'e', REBOTADA: 'e', FALLIDA: 'e', ERROR: 'e', RECHAZADA: 'e', ALTA: 'e', ANULADA: 'm', INCOBRABLE: 'e', DESACTIVADO: 'm', BAJA: 'm', DEUDA_CANCELADA: 'm', EXCLUIDA: 'm', CANCELADA: 'm', REVERTIDA: 'm', CADUCADO: 'm', RECTIFICADA: 'm', INACTIVA: 'm',
    PENDIENTE: 'w', PENDIENTE_ACTIVACION: 'w', PENDIENTE_CONCILIACION: 'w', BORRADOR: 'm', RETENIDA: 'w', ESCALADA: 'w', INFORMACION_SOLICITADA: 'w', DUPLICADO: 'w', MEDIA: 'w', EN_CURSO: 'i', INVITADO: 'i', PAUSADA: 'w', PARCIAL: 'w', ABIERTA: 'e', EN_COLA: 'i', INTERRUMPIDA: 'w', EN_EJECUCION: 'i',
    PAGADA: 'ok', CONCILIADO: 'ok', APROBADA: 'ok', APROBADA_CON_CONDICION: 'ok', ENTREGADA: 'ok', ACTIVO: 'ok', ACTIVA: 'ok', VALIDA: 'ok', COMPLETADA: 'ok', RESUELTA: 'ok', EJECUTADA: 'ok', CERRADA: 'm', COMPLETADO: 'ok', EN_PAUSA: 'w',
    ENVIADA: 'i', EMITIDA: 'i', APROBADA_EMISION: 'i', PARCIALMENTE_CONCILIADA: 'i', RECTIFICATIVA: 'i', BAJA_PRIORIDAD: 'm',
  };
  V.ETIQUETA = { PARCIALMENTE_CONCILIADA: 'Cobro parcial', PENDIENTE_ACTIVACION: 'Pendiente de activación', PENDIENTE_CONCILIACION: 'Pendiente de conciliar', APROBADA_CON_CONDICION: 'Aprobada con condición', INFORMACION_SOLICITADA: 'Información solicitada', PARCIAL: 'Diferencia pendiente', VALIDA: 'Válida', EN_COLA: 'En cola' };
  V.textoEstado = (s) => V.ETIQUETA[s] || V.texto(s);
  V.insignia = (s) => '<span class="badge ' + (V.CLASE_ESTADO[s] || '') + '">' + V.esc(V.textoEstado(s)) + '</span>';
  V.etiqueta = (s) => '<span class="tag">' + V.esc(s) + '</span>';
  V.vacio = (titulo, texto = '', accion = '') => '<div class="empty"><h1 tabindex="-1">' + titulo + '</h1><p>' + texto + '</p>' + accion + '</div>';
  V.cabecera = (titulo, acciones = '', miga = '', sub = '') => {
    const p = V.actual && V.actual.pantalla;
    return `${miga ? '<nav class="crumb" aria-label="Ruta">' + miga + '</nav>' : ''}
    <div class="ht ${sub ? 'has-sub' : ''}"><h1 tabindex="-1">${titulo}</h1>${acciones ? '<div class="acts">' + acciones + '</div>' : ''}</div>
    ${sub ? '<div class="sub"><div class="meta">' + sub + '</div></div>' : ''}${p ? '<span class="sr">' + p.codigo + '</span>' : ''}`;
  };
  V._fid = 0;
  V.campo = (o) => {
    const id = o.id || 'f-' + (o.name || 'x') + '-' + ++V._fid;
    const req = o.req ? ' required aria-required="true"' : '';
    const val = o.value ?? '';
    const ev = o.on ? (['select', 'date', 'month', 'switch', 'checkbox'].includes(o.type) ? ' data-change="' + o.on + '"' : ' data-input="' + o.on + '"') : '';
    const desc = ' aria-describedby="' + (o.hint ? id + '-h ' : '') + id + '-m"';
    if (o.type === 'switch') return `<div class="f sw-row ${o.cls || ''}"><label for="${id}">${o.label}</label><input id="${id}" name="${o.name}" type="checkbox" role="switch" class="sw" ${o.value ? 'checked' : ''}${o.dis ? ' disabled' : ''}${desc}${ev}>${o.hint ? '<div class="hint" id="' + id + '-h">' + o.hint + '</div>' : ''}<div class="msg" id="${id}-m" aria-live="polite"></div></div>`;
    let input;
    if (o.type === 'select') input = `<select id="${id}" name="${o.name}"${req}${o.dis ? ' disabled' : ''}${desc}${ev}>${o.options.map((op) => { const [v, l] = Array.isArray(op) ? op : [op, op]; return '<option value="' + V.esc(v) + '"' + (String(v) === String(val) ? ' selected' : '') + '>' + V.esc(l) + '</option>'; }).join('')}</select>`;
    else if (o.type === 'textarea') input = `<textarea id="${id}" name="${o.name}" rows="${o.rows || 3}"${req}${o.ph ? ' placeholder="' + V.esc(o.ph) + '"' : ''}${desc}${ev}${o.attrs || ''}>${V.esc(val)}</textarea>`;
    else input = `<input id="${id}" name="${o.name}" type="${o.type || 'text'}" value="${V.esc(val)}"${req}${o.ph ? ' placeholder="' + V.esc(o.ph) + '"' : ''}${o.dis ? ' disabled' : ''}${o.attrs || ''}${desc}${ev}>`;
    return `<div class="f ${o.cls || ''}"><label for="${id}"${o.req ? ' class="req"' : ''}>${o.label}</label>${input}${o.hint ? '<div class="hint" id="' + id + '-h">' + o.hint + '</div>' : ''}<div class="msg" id="${id}-m" aria-live="polite"></div></div>`;
  };
  V.errorCampo = (input, msg) => {
    let caja = input.closest('.f') && input.closest('.f').querySelector('.msg');
    if (!caja) { caja = document.createElement('div'); caja.className = 'msg inline'; input.after(caja); }
    if (input.closest('.f')) input.closest('.f').classList.add('err');
    input.classList.add('is-err'); input.setAttribute('aria-invalid', 'true');
    caja.textContent = msg; input.focus();
    return false;
  };
  V.limpiarErrores = (raiz) => {
    raiz.querySelectorAll('.f.err').forEach((f) => f.classList.remove('err'));
    raiz.querySelectorAll('.msg').forEach((m) => { m.textContent = ''; });
    raiz.querySelectorAll('[aria-invalid]').forEach((i) => { i.removeAttribute('aria-invalid'); i.classList.remove('is-err'); });
  };
  V.datos = (raiz) => {
    const o = {};
    raiz.querySelectorAll('input[name],select[name],textarea[name]').forEach((i) => {
      if (i.type === 'checkbox') o[i.name] = i.checked; else if (i.type === 'radio') { if (i.checked) o[i.name] = i.value; } else o[i.name] = i.value;
    });
    return o;
  };
  V.pestanas = (items, activa, act = 'tab', label = 'Secciones') => '<div class="tabs" role="tablist" aria-label="' + label + '">' + items.map(([k, l, n]) =>
    `<button role="tab" type="button" aria-selected="${k === activa}" class="${k === activa ? 'on' : ''}" data-act="${act}" data-k="${k}">${l}${n !== undefined ? ' <span class="tcount">' + n + '</span>' : ''}</button>`).join('') + '</div>';
  V.kpi = (label, valor, sub = '', cls = '', o = null) => {
    const dentro = `<span class="k-l">${label}</span><span class="k-v">${valor}</span>${sub ? '<span class="k-s">' + sub + '</span>' : ''}`;
    return o && o.act ? `<button type="button" class="kpi ${cls}" data-act="${o.act}" data-k="${o.k || ''}" aria-expanded="${!!o.abierto}">${dentro}</button>` : `<div class="kpi ${cls}">${dentro}</div>`;
  };
  V.tabla = (cols, filas, vacia = 'No hay elementos.', cls = '') => (filas.length
    ? '<div class="tw ' + cls + '"><table><thead><tr>' + cols.map((c) => '<th scope="col"' + (c.r ? ' class="r"' : '') + '>' + c.h + '</th>').join('') + '</tr></thead><tbody>' + filas.join('') + '</tbody></table></div>'
    : '<div class="tempty">' + vacia + '</div>');
  V.enlaceCliente = (c) => (c ? '<a href="#/clientes/' + c.id + '">' + V.esc(c.nombreComercial) + '</a>' : '—');
  V.enlaceFactura = (f) => (f ? '<a class="inv nowrap" href="#/facturas/' + f.id + (f.esEditable ? '/borrador' : '') + '">' + V.esc(f.numero || 'Borrador') + '</a>' : '—');
  V.alerta = (tipo, html) => '<div class="alert ' + tipo + '"><div>' + html + '</div></div>';
})();
