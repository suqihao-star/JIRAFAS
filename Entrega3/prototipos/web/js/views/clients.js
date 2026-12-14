/* UI-04 Clientes · UI-05 Ficha · UI-06 Formulario · UI-07 Importar CSV · UI-08 Baja o pausa · UI-09 Descuento · UI-25 Acción masiva */
'use strict';

T.SECTORS = ['Energía', 'Industria', 'Servicios', 'Administración pública'];
T.COUNTRIES = { 'España': 'EUR', 'Portugal': 'EUR', 'Francia': 'EUR', 'Reino Unido': 'GBP', 'Estados Unidos': 'USD', 'México': 'MXN' };
T.CONTACT_TYPES = { FACTURACION: 'Facturación', IMPAGOS: 'Impagos', CONTRATACION: 'Contratación', TECNICO: 'Técnico' };
T.LANGS = { es: 'Español', en: 'Inglés', pt: 'Portugués', fr: 'Francés' };
T.ctTypes = (ct) => ct.tipos.map((t, i) => (i ? T.CONTACT_TYPES[t].toLowerCase() : T.CONTACT_TYPES[t])).join(', ');

/* ---------- UI-04 Listado ---------- */
const defaultFilters = () => ({ q: '', sector: '', estadoFactura: '', tag: '', fav: false });
const activeFilters = (f) => ['sector', 'estadoFactura', 'tag', 'fav'].filter((k) => f[k]).length;
const clientMatches = (c, f) => {
  if (f.q) {
    const n = T.norm(f.q);
    const hay = [c.comercial, c.razon, c.nif, ...c.contacts.map((x) => x.nombre + ' ' + x.correo)].map(T.norm).join(' ');
    if (!hay.includes(n)) return false;
  }
  if (f.sector && c.sector !== f.sector) return false;
  if (f.tag && !c.tags.includes(f.tag)) return false;
  if (f.fav && !T.isFav(c.id)) return false;
  if (f.estadoFactura) {
    const inv = T.db.invoices.filter((i) => i.clientId === c.id);
    if (f.estadoFactura === 'IMPAGADA' && !inv.some((i) => T.pending(i) > 0)) return false;
    if (f.estadoFactura === 'VENCIDA' && !inv.some(T.isOverdue)) return false;
    if (f.estadoFactura === 'AL_CORRIENTE' && inv.some((i) => T.pending(i) > 0)) return false;
  }
  return true;
};

T.views.clients = {
  menu: 'clients',
  st() { return (T.ui.clients = T.ui.clients || { f: defaultFilters(), sel: new Set(), saved: '' }); },
  list() { const f = this.st().f; return T.visibleClients().filter((c) => clientMatches(c, f)).sort((a, b) => a.comercial.localeCompare(b.comercial, 'es')); },
  render() {
    const st = this.st();
    const f = st.f;
    const all = T.visibleClients();
    const tags = [...new Set(all.flatMap((c) => c.tags))].sort();
    const saved = T.db.savedFilters[T.me().id] || [];
    const n = activeFilters(f);
    return `
      ${T.head('Clientes', '<a class="btn" href="#/clientes/importar">Importar CSV</a><a class="btn p" href="#/clientes/nuevo">Añadir cliente</a>')}
      <section class="card filters-card">
        ${T.field({ label: 'Buscar', name: 'q', value: f.q, ph: 'Nombre, NIF, contacto o correo', type: 'search', on: 'filter', cls: 'fq' })}
        <details class="more-filters" ${n || window.innerWidth > 700 ? 'open' : ''}><summary>Filtros${n ? ' · ' + n + ' activos' : ''}</summary>
        <div class="filters f4">
          ${T.field({ label: 'Sector', name: 'sector', type: 'select', value: f.sector, options: [['', 'Todos'], ...T.SECTORS], on: 'filter' })}
          ${T.field({ label: 'Estado de factura', name: 'estadoFactura', type: 'select', value: f.estadoFactura, options: [['', 'Todos'], ['IMPAGADA', 'Con importe pendiente'], ['VENCIDA', 'Con facturas vencidas'], ['AL_CORRIENTE', 'Al corriente']], on: 'filter' })}
          ${T.field({ label: 'Etiqueta', name: 'tag', type: 'select', value: f.tag, options: [['', 'Todas'], ...tags], on: 'filter' })}
          ${T.field({ label: 'Filtros guardados', name: 'saved', type: 'select', value: st.saved, options: [['', saved.length ? 'Elegir…' : 'Ninguno guardado'], ...saved.map((s) => s.nombre)], on: 'loadSaved' })}
        </div>
        <div class="row mt"><label class="check"><input type="checkbox" class="sw" role="switch" data-change="filter" name="fav" ${f.fav ? 'checked' : ''}> Solo favoritos</label>
          <button class="btn sm l" data-act="saveFilter">Guardar filtro</button><button class="btn sm l" data-act="clearFilter">Limpiar filtros</button></div>
        </details>
      </section>
      <div id="results">${this.results()}</div>`;
  },
  results() {
    const st = this.st();
    const list = this.list();
    [...st.sel].forEach((id) => { if (!list.find((c) => c.id === id)) st.sel.delete(id); });
    const admin = T.isAdmin();
    const all = list.length && list.every((c) => st.sel.has(c.id));
    return `${admin ? `<div class="toolbar"><label class="check"><input type="checkbox" data-change="selAll" ${all ? 'checked' : ''} ${!all && st.sel.size ? 'data-indet="1"' : ''}> Seleccionar todos</label><span class="small">${st.sel.size} seleccionados</span><span class="toolbar-r"><button class="btn sm" data-act="mass" ${st.sel.size ? '' : 'disabled'}>Acción masiva</button></span></div>` : ''}
      <section class="card">
        ${T.table([
          ...(admin ? [{ h: '<span class="sr">Seleccionar</span>' }] : []),
          { h: '<span class="sr">Favorito</span>' }, { h: 'Nombre comercial' }, { h: 'NIF' }, { h: 'Responsable' }, { h: 'Estado' }, { h: 'Etiquetas' }, { h: 'Pendiente', r: 1 }],
          list.map((c) => `<tr class="${st.sel.has(c.id) ? 'sel' : ''}">
            ${admin ? '<td><input type="checkbox" data-change="sel" data-id="' + c.id + '" ' + (st.sel.has(c.id) ? 'checked' : '') + ' aria-label="Seleccionar ' + T.esc(c.comercial) + '"></td>' : ''}
            <td><button class="star ${T.isFav(c.id) ? 'on' : ''}" data-act="fav" data-id="${c.id}" aria-pressed="${T.isFav(c.id)}" aria-label="Favorito: ${T.esc(c.comercial)}">${T.icon('star')}</button></td>
            <td><a href="#/clientes/${c.id}"><b>${T.esc(c.comercial)}</b></a></td>
            <td>${c.nif ? T.esc(c.nif) : '<span class="badge w">falta NIF</span>'}</td>
            <td>${T.esc(T.uname(c.responsable))}</td>
            <td>${T.badge(c.estado)}</td>
            <td>${c.tags.map(T.tag).join('') || '—'}</td>
            <td class="r">${T.money(T.clientPending(c.id))} EUR</td></tr>`), 'No hay clientes con estos filtros. <button class="btn sm l" data-act="clearFilter">Limpiar filtros</button>')}
        <p class="small" role="status">${list.length} resultado${list.length === 1 ? '' : 's'} · ${admin ? 'ves todos los clientes' : 'solo se muestran tus clientes asignados'}</p>
      </section>`;
  },
  mount(root) { root.querySelectorAll('[data-indet]').forEach((c) => { c.indeterminate = true; }); },
  // Actualiza solo los resultados, sin tocar los filtros (no se pierde el foco ni el texto escrito).
  update() {
    const box = document.getElementById('results');
    if (!box) return;
    const key = T.focusKey(document.activeElement);
    box.innerHTML = this.results();
    T.enhance(box);
    this.mount(box);
    if (key && box.querySelector(key.sel)) T.restoreFocus(key);
    const sum = document.querySelector('.more-filters summary');
    const n = activeFilters(this.st().f);
    if (sum) sum.textContent = 'Filtros' + (n ? ' · ' + n + ' activos' : '');
  },
  acts: {
    filter(el) {
      const st = T.views.clients.st();
      st.f[el.name] = el.type === 'checkbox' ? el.checked : el.value;
      st.saved = '';
      if (el.name === 'q') T.timer('clientsQ', () => T.views.clients.update(), 180);
      else T.views.clients.update();
    },
    loadSaved(el) {
      const s = (T.db.savedFilters[T.me().id] || []).find((x) => x.nombre === el.value);
      if (s) { const st = T.views.clients.st(); st.f = { ...defaultFilters(), ...s.f }; st.saved = s.nombre; T.refresh(); }
    },
    clearFilter() { const st = T.views.clients.st(); st.f = defaultFilters(); st.saved = ''; T.refresh(); },
    saveFilter() {
      T.modal({
        title: 'Guardar filtro',
        body: T.field({ label: 'Nombre del filtro', name: 'n', req: true, ph: 'Por ejemplo, Mis impagados' }),
        foot: '<button class="btn" data-act="close">Cancelar</button><button class="btn p" data-act="ok">Guardar filtro</button>',
        acts: {
          ok(b) {
            const i = b.closest('.modal').querySelector('[name=n]');
            if (!i.value.trim()) return T.fieldError(i, 'Escribe un nombre.');
            const l = (T.db.savedFilters[T.me().id] = T.db.savedFilters[T.me().id] || []);
            const st = T.views.clients.st();
            const ex = l.find((x) => x.nombre === i.value.trim());
            if (ex) ex.f = { ...st.f }; else l.push({ nombre: i.value.trim(), f: { ...st.f } });
            st.saved = i.value.trim();
            T.save(); T.closeModal(); T.refresh(); T.toast('Filtro guardado.');
          },
        },
      });
    },
    fav(el) { T.toggleFav(el.dataset.id); T.views.clients.update(); },
    sel(el) { const s = T.views.clients.st().sel; el.checked ? s.add(el.dataset.id) : s.delete(el.dataset.id); T.views.clients.update(); },
    selAll(el) { const st = T.views.clients.st(); st.sel = new Set(el.checked ? T.views.clients.list().map((c) => c.id) : []); T.views.clients.update(); },
    mass() { T.massAction([...T.views.clients.st().sel]); },
  },
};

/* UI-25 Acción masiva: muestra afectados, omitidos y excluidos con su motivo */
T.massAction = (ids) => {
  const users = T.activeUsers();
  const plan = (m) => {
    const d = T.formData(m);
    const res = { ok: [], omit: [], excl: [] };
    ids.forEach((id) => {
      const c = T.client(id);
      if (!T.canSeeClient(c)) return res.excl.push([c, 'sin permiso sobre el cliente']);
      if (d.accion === 'REASIGNAR') { if (c.responsable === d.to) res.omit.push([c, 'ya tiene ese responsable']); else res.ok.push(c); }
      else if (d.tag && c.tags.includes(d.tag.trim())) res.omit.push([c, 'ya tiene la etiqueta']);
      else res.ok.push(c);
    });
    return res;
  };
  const draw = (m) => {
    const accion = m.querySelector('[name=accion]').value;
    const ex = m.querySelector('#mass-extra');
    if (ex.dataset.a !== accion) {
      ex.dataset.a = accion;
      ex.innerHTML = accion === 'REASIGNAR'
        ? T.field({ label: 'Nuevo responsable', name: 'to', type: 'select', options: users.map((u) => [u.id, u.name + ' · ' + T.ROLES[u.role]]), on: 'redraw' })
        : T.field({ label: 'Etiqueta que se añadirá', name: 'tag', req: true, ph: 'Por ejemplo, campaña 2027', on: 'redraw' });
    }
    const r = plan(m);
    m.querySelector('#mass-sum').innerHTML = 'Se aplicará a <b>' + r.ok.length + ' clientes</b> (' + ids.length + ' seleccionados, ' + r.omit.length + ' omitidos, ' + r.excl.length + ' excluidos).' +
      (r.omit.length || r.excl.length ? '<ul class="small">' + [...r.omit, ...r.excl].map(([c, why]) => '<li>' + T.esc(c.comercial) + ': ' + why + '</li>').join('') + '</ul>' : '');
  };
  T.modal({
    title: 'Acción masiva sobre clientes',
    body: `${T.field({ label: 'Acción', name: 'accion', type: 'select', options: [['REASIGNAR', 'Reasignar clientes'], ['ETIQUETAR', 'Etiquetar clientes']], on: 'redraw', hint: 'Ninguna de estas acciones tiene impacto económico, así que no requieren aprobación ni confirmación reforzada.' })}
      <div id="mass-extra"></div>
      <div class="alert i" aria-live="polite"><div id="mass-sum"></div></div>`,
    foot: '<button class="btn" data-act="close">Cancelar</button><button class="btn p" data-act="ok">Confirmar acción</button>',
    onMount: draw,
    acts: {
      redraw: (el) => draw(el.closest('.modal')),
      ok(el) {
        const m = el.closest('.modal');
        const d = T.formData(m);
        const r = plan(m);
        if (d.accion === 'ETIQUETAR' && !(d.tag || '').trim()) return T.fieldError(m.querySelector('[name=tag]'), 'Escribe la etiqueta.');
        if (!r.ok.length) return T.toast('No hay clientes a los que aplicar la acción.', 'err');
        if (d.accion === 'REASIGNAR') {
          const to = T.user(d.to);
          r.ok.forEach((c) => {
            const prev = c.responsable;
            c.responsable = to.id;
            T.db.tasks.forEach((t) => { if (t.clientId === c.id && !t.hecha) t.responsable = to.id; });
            T.timeline(c.id, 'Responsable cambiado: ' + T.uname(prev) + ' → ' + to.name);
            T.audit('Reasignar cliente', 'Cliente ' + c.comercial, 'Acción masiva', [{ campo: 'responsable', antes: T.uname(prev), despues: to.name }]);
          });
          T.notify([to.id], T.me().name + ' te ha asignado ' + r.ok.length + ' clientes', '#/clientes', 'ASIGNACION');
          T.toast(r.ok.length + ' clientes reasignados a ' + to.name + '.');
        } else {
          const tag = d.tag.trim();
          r.ok.forEach((c) => c.tags.push(tag));
          T.audit('Etiquetar clientes', r.ok.length + ' clientes', 'Etiqueta «' + tag + '»', []);
          T.toast('Etiqueta añadida a ' + r.ok.length + ' clientes.');
        }
        T.views.clients.st().sel = new Set();
        T.save(); T.closeModal(); T.refresh();
      },
    },
  });
};

/* ---------- UI-05 Ficha ---------- */
T.views.client = {
  menu: 'clients',
  render(p) {
    const c = T.client(p.id);
    if (!c) return T.empty('Cliente no encontrado', '', '<a class="btn" href="#/clientes">Volver a Clientes</a>');
    if (!T.canSeeClient(c)) return T.empty('Sin permiso', 'Este cliente no está asignado a ti.', '<a class="btn" href="#/clientes">Volver a Clientes</a>');
    const tab = p.tab || 'resumen';
    const invs = T.db.invoices.filter((i) => i.clientId === c.id).sort((a, b) => (b.emision || '9').localeCompare(a.emision || '9'));
    const tasks = T.db.tasks.filter((t) => t.clientId === c.id && !t.hecha);
    const incs = T.db.incidents.filter((i) => i.clientId === c.id);
    const pend = T.clientPending(c.id);
    const credit = T.r2(invs.reduce((s, i) => s + T.credit(i), 0));
    const exc = c.excepcion;
    const sub = `<div class="meta">${T.badge(c.estado)} <span>NIF ${c.nif ? T.esc(c.nif) : '<span class="badge w">falta</span>'}</span><span>${T.esc(c.pais)} · ${c.moneda}</span><span>Responsable: ${T.esc(T.uname(c.responsable))}</span>${exc ? '<span class="badge ' + (exc.estado === 'APROBADA' ? 'ok' : 'w') + '">Excepción: ' + (exc.tipo === 'PRIMER_MES_GRATIS' ? 'primer mes gratis' : exc.tipo === 'SIN_PRORRATEO' ? 'sin prorrateo' : 'inicio futuro') + ' · ' + exc.estado.toLowerCase() + '</span>' : ''}</div>
      <div class="meta">${c.tags.map(T.tag).join('')}<button class="btn sm l" data-act="addTag">+ Etiqueta</button>
      <button class="btn sm favbtn ${T.isFav(c.id) ? 'on' : ''}" data-act="fav" aria-pressed="${T.isFav(c.id)}">${T.icon('star')} ${T.isFav(c.id) ? 'Favorito' : 'Marcar favorito'}</button></div>`;
    const subsTable = T.table([{ h: 'Plan' }, { h: 'Precio', r: 1 }, { h: 'Estado' }, { h: 'Descuentos' }, { h: '' }],
      c.subs.map((s) => `<tr><td>${T.esc(s.plan)}</td><td class="r nowrap">${T.money(s.precio)} EUR/mes</td><td>${T.badge(s.estado)}${T.subState(s) ? '<div class="small">' + T.esc(T.subState(s)) + '</div>' : ''}</td>
        <td>${s.descuentos.map((d) => (d.tipo === 'PORCENTAJE' ? d.valor + ' %' : T.money(d.valor) + ' EUR') + ' <span class="small">(' + T.dm(d.desde) + '–' + T.dm(d.hasta) + ')</span>').join('<br>') || '—'}</td>
        <td class="r nowrap">${['ACTIVA', 'PAUSADA', 'PENDIENTE'].includes(s.estado) ? '<button class="btn sm" data-act="pause" data-id="' + s.id + '">Baja o pausa</button>' : ''}${s.estado === 'PAUSADA' || s.pausa || s.baja ? ' <button class="btn sm l" data-act="resume" data-id="' + s.id + '">' + (s.estado === 'PAUSADA' ? 'Reactivar' : 'Cancelar programación') + '</button>' : ''}</td></tr>`), 'Sin suscripciones.');
    const full = tab === 'contactos';
    const contactsTable = T.table([{ h: 'Nombre' }, { h: 'Correo' }, { h: 'Tipo' }, ...(full ? [{ h: 'Idioma' }, { h: 'WhatsApp' }, { h: 'Estado' }] : []), { h: '' }],
      c.contacts.map((ct) => `<tr class="${ct.activo ? '' : 'dim'}"><td>${T.esc(ct.nombre)}${!full && !ct.activo ? ' <span class="small">(inactivo)</span>' : ''}</td><td>${T.esc(ct.correo)} ${ct.rebota ? '<span class="badge e">rebota</span>' : ''}</td><td>${T.ctTypes(ct)}</td>${full ? '<td>' + (T.LANGS[ct.idioma] || ct.idioma) + '</td><td>' + (ct.whatsapp ? 'Sí' : 'No') + '</td><td>' + (ct.activo ? 'Activo' : 'Inactivo') + '</td>' : ''}
        <td class="r nowrap"><button class="btn sm l" data-act="editContact" data-id="${ct.id}">Editar</button> <button class="btn sm l" data-act="toggleContact" data-id="${ct.id}">${ct.activo ? 'Marcar inactivo' : 'Reactivar'}</button></td></tr>`)) +
      '<button class="btn sm l mt" data-act="editContact">+ Añadir contacto</button>';
    const tasksTable = T.table([{ h: 'Tarea' }, { h: 'Fecha prevista' }, { h: 'Responsable' }, { h: '' }],
      tasks.map((t) => `<tr><td>${T.esc(t.texto)}</td><td class="nowrap">${T.dm(t.fecha)}</td><td>${T.esc(T.uname(t.responsable))}</td><td class="r"><button class="btn sm" data-act="doneTask" data-id="${t.id}">Completar</button></td></tr>`), 'Sin tareas pendientes.') +
      '<button class="btn sm l mt" data-act="addTask">+ Añadir tarea</button>';
    const tl = '<ul class="tl">' + c.timeline.slice(0, tab === 'linea' ? 200 : 6).map((e) => '<li><b>' + T.dm(e.fecha) + '</b>' + T.esc(e.texto) + '</li>').join('') + '</ul>';
    const invTable = T.table([{ h: 'Nº' }, { h: 'Emisión' }, { h: 'Vencimiento' }, { h: 'Total', r: 1 }, { h: 'Pendiente', r: 1 }, { h: 'Estado' }],
      invs.map((i) => `<tr><td>${T.invLink(i)}</td><td>${T.dm(i.emision)}</td><td>${T.dm(i.vencimiento)}</td><td class="r">${T.money(T.totals(i).total)}</td><td class="r">${T.money(T.pending(i))}</td><td>${T.badge(T.invState(i))}${T.credit(i) ? ' <span class="badge ok">saldo a favor ' + T.money(T.credit(i)) + '</span>' : ''}</td></tr>`), 'Sin facturas.');
    const incTable = T.table([{ h: 'Nº' }, { h: 'Tipo' }, { h: 'Título' }, { h: 'Prioridad' }, { h: 'Estado' }],
      incs.map((i) => `<tr><td><a class="nowrap" href="#/incidencias/${i.id}">${i.id}</a></td><td>${i.tipo}</td><td>${T.esc(i.titulo)}</td><td>${T.badge(i.prioridad)}</td><td>${T.badge(i.estado)}</td></tr>`), 'Sin incidencias.');

    let body;
    if (tab === 'resumen') {
      const overdue = invs.filter(T.isOverdue).length;
      body = `<div class="kpis mb">
          ${T.kpi('Pendiente de cobro', T.money(pend) + ' EUR', overdue === 1 ? '1 factura vencida' : overdue + ' facturas vencidas', overdue ? 'e' : '')}
          ${T.kpi(credit ? 'Saldo a favor del cliente' : 'Facturado este año', T.money(credit || invs.filter((i) => i.emision && i.emision.startsWith(T.TODAY.slice(0, 4))).reduce((s, i) => s + T.totals(i).total, 0)) + ' EUR', credit ? 'Por cobros superiores al importe rectificado' : invs.filter((i) => i.numero).length + ' facturas', credit ? 'ok' : '')}
          ${T.kpi('Condiciones de pago', c.condiciones + ' días', 'Cliente desde ' + T.dmy(c.inicio))}
          ${T.kpi('Incidencias abiertas', incs.filter((i) => ['ABIERTA', 'EN_CURSO'].includes(i.estado)).length, '')}
        </div>
        ${!T.fiscalOk(c) ? '<div class="alert w"><div><b>Datos fiscales incompletos.</b> No se podrán emitir facturas hasta completarlos. <a href="#/clientes/' + c.id + '/editar">Completar ahora</a></div></div>' : ''}
        <div class="grid2">
          <section class="card"><h2>Suscripciones</h2>${subsTable}</section>
          <section class="card"><h2>Contactos</h2>${contactsTable}</section>
          <section class="card"><h2>Tareas pendientes</h2>${tasksTable}</section>
          <section class="card"><div class="card-h"><h2>Línea temporal</h2><div class="r"><a href="#/clientes/${c.id}/linea">Ver todo</a></div></div>${tl}</section>
        </div>`;
    } else if (tab === 'contactos') body = '<section class="card">' + contactsTable + '</section>';
    else if (tab === 'suscripciones') body = '<section class="card">' + subsTable + '<p class="small">Durante una pausa no se generan mensualidades; las facturas pendientes siguen en recobro (BR-14, BR-15).</p></section>';
    else if (tab === 'facturas') body = '<section class="card">' + invTable + '</section>';
    else if (tab === 'tareas') body = '<section class="card">' + tasksTable + '</section>';
    else if (tab === 'linea') body = '<section class="card">' + tl + '</section>';
    else if (tab === 'incidencias') body = '<section class="card">' + incTable + '</section>';
    else {
      body = `<section class="card"><dl class="dl">
        <dt>Razón social</dt><dd>${T.esc(c.razon)}</dd><dt>NIF</dt><dd>${T.esc(c.nif || '—')}</dd><dt>Domicilio fiscal</dt><dd>${T.esc(c.domicilio || '—')}</dd>
        <dt>País</dt><dd>${T.esc(c.pais)}</dd><dt>Moneda</dt><dd>${c.moneda}</dd><dt>Sector</dt><dd>${T.esc(c.sector)}</dd>
        <dt>Centro de coste</dt><dd>${T.esc((T.db.costCenters.find((x) => x.id === c.centro) || {}).nombre || '—')}${(T.db.costCenters.find((x) => x.id === c.centro) || {}).activo === false ? ' (desactivado)' : ''}</dd>
        <dt>Condiciones de pago</dt><dd>${c.condiciones} días</dd><dt>Documento firmado</dt><dd>${T.esc(c.documento || '—')}</dd>
        </dl></section>`;
    }
    return `${T.head(T.esc(c.comercial), `<a class="btn" href="#/clientes/${c.id}/editar">Editar</a><button class="btn" data-act="discount">Solicitar descuento</button><button class="btn" data-act="incident">Crear incidencia</button><button class="btn p" data-act="newInvoice">Nueva factura puntual</button>`,
      '<a href="#/clientes">Clientes</a> / ' + T.esc(c.comercial), sub)}
      ${T.tabs([['resumen', 'Resumen'], ['datos', 'Datos fiscales'], ['contactos', 'Contactos', c.contacts.length], ['suscripciones', 'Suscripciones'], ['facturas', 'Facturas', invs.length], ['tareas', 'Tareas', tasks.length], ['linea', 'Línea temporal'], ['incidencias', 'Incidencias', incs.length]], tab, 'tab', 'Secciones de la ficha')}
      ${body}`;
  },
  acts: {
    tab(el) { const id = T.current.params.id; T.go('#/clientes/' + id + (el.dataset.k === 'resumen' ? '' : '/' + el.dataset.k)); },
    fav() { T.toggleFav(T.current.params.id); T.refresh(); },
    addTag() {
      const c = T.client(T.current.params.id);
      T.modal({
        title: 'Etiquetas',
        body: T.field({ label: 'Nueva etiqueta', name: 't', attrs: ' list="taglist"' }) + '<datalist id="taglist">' + [...new Set(T.db.clients.flatMap((x) => x.tags))].map((t) => '<option value="' + T.esc(t) + '">').join('') + '</datalist>' +
          (c.tags.length ? '<p class="small">Etiquetas actuales (pulsa para quitar):</p><div class="row">' + c.tags.map((t) => '<button class="tag tagbtn" data-act="rm" data-t="' + T.esc(t) + '" aria-label="Quitar etiqueta ' + T.esc(t) + '">' + T.esc(t) + ' ×</button>').join('') + '</div>' : ''),
        foot: '<button class="btn" data-act="close">Cancelar</button><button class="btn p" data-act="ok">Añadir etiqueta</button>',
        acts: {
          rm(b) { c.tags = c.tags.filter((t) => t !== b.dataset.t); T.save(); T.closeModal(); T.refresh(); },
          ok(b) {
            const i = b.closest('.modal').querySelector('[name=t]');
            const v = i.value.trim();
            if (!v) return T.fieldError(i, 'Escribe la etiqueta.');
            if (!c.tags.includes(v)) c.tags.push(v);
            T.save(); T.closeModal(); T.refresh();
          },
        },
      });
    },
    editContact(el) { T.contactModal(T.client(T.current.params.id), el.dataset.id); },
    toggleContact(el) {
      const c = T.client(T.current.params.id);
      const ct = c.contacts.find((x) => x.id === el.dataset.id);
      if (ct.activo && ct.tipos.includes('FACTURACION') && c.contacts.filter((x) => x.activo && x.tipos.includes('FACTURACION')).length === 1) {
        return T.toast('Es el único contacto de facturación activo. Añade otro antes de desactivarlo.', 'err');
      }
      ct.activo = !ct.activo;
      T.timeline(c.id, 'Contacto ' + ct.nombre + (ct.activo ? ' reactivado' : ' marcado como inactivo'));
      T.save(); T.refresh();
    },
    addTask() {
      const c = T.client(T.current.params.id);
      T.modal({
        title: 'Añadir tarea',
        body: T.field({ label: 'Tarea', name: 'texto', req: true }) + '<div class="formgrid">' + T.field({ label: 'Fecha prevista', name: 'fecha', type: 'date', req: true, value: T.addDays(T.TODAY, 1) }) +
          T.field({ label: 'Responsable', name: 'resp', type: 'select', value: c.responsable, options: T.activeUsers().map((u) => [u.id, u.name]) }) + '</div>',
        foot: '<button class="btn" data-act="close">Cancelar</button><button class="btn p" data-act="ok">Añadir tarea</button>',
        acts: {
          ok(b) {
            const m = b.closest('.modal');
            T.clearErrors(m);
            const d = T.formData(m);
            if (!d.texto.trim()) return T.fieldError(m.querySelector('[name=texto]'), 'Describe la tarea.');
            if (!d.fecha) return T.fieldError(m.querySelector('[name=fecha]'), 'Elige una fecha.');
            T.db.tasks.push({ id: T.uid('t'), clientId: c.id, texto: d.texto.trim(), fecha: d.fecha, responsable: d.resp, hecha: false });
            if (d.resp !== T.me().id) T.notify([d.resp], 'Nueva tarea: ' + d.texto.trim() + ' · ' + c.comercial, '#/clientes/' + c.id + '/tareas', 'TAREA');
            T.save(); T.closeModal(); T.refresh(); T.toast('Tarea añadida.');
          },
        },
      });
    },
    doneTask(el) { T.completeTask(T.db.tasks.find((x) => x.id === el.dataset.id)); T.save(); T.refresh(); T.toast('Tarea completada.'); },
    pause(el) { T.pauseModal(T.client(T.current.params.id), el.dataset.id); },
    resume(el) {
      const c = T.client(T.current.params.id);
      const s = c.subs.find((x) => x.id === el.dataset.id);
      const now = s.estado === 'PAUSADA';
      T.confirm({ title: now ? 'Reactivar suscripción' : 'Cancelar programación', text: now ? 'La suscripción ' + T.esc(s.plan) + ' volverá a generar mensualidades desde hoy.' : 'Se cancelará la pausa o baja programada de ' + T.esc(s.plan) + '.', ok: now ? 'Reactivar' : 'Cancelar programación', onOk: () => {
        const prev = s.estado;
        if (now) s.estado = 'ACTIVA';
        s.pausa = null; s.baja = null;
        T.timeline(c.id, now ? 'Suscripción ' + s.plan + ' reactivada' : 'Programación de ' + s.plan + ' cancelada');
        T.audit(now ? 'Reactivar suscripción' : 'Cancelar programación de suscripción', 'Cliente ' + c.comercial, s.plan, [{ campo: 'estado', antes: prev, despues: s.estado }]);
        T.save(); T.refresh();
      } });
    },
    discount() { T.discountModal(T.client(T.current.params.id)); },
    incident() { T.incidentModal({ clientId: T.current.params.id }); },
    newInvoice() { T.newDraft(T.current.params.id); },
  },
};

T.contactModal = (c, ctId) => {
  const ct = ctId ? c.contacts.find((x) => x.id === ctId) : null;
  T.modal({
    title: ct ? 'Editar contacto' : 'Añadir contacto',
    body: `<div class="formgrid">${T.field({ label: 'Nombre', name: 'nombre', req: true, value: ct ? ct.nombre : '' })}${T.field({ label: 'Correo', name: 'correo', type: 'email', req: true, value: ct ? ct.correo : '' })}
      ${T.field({ label: 'Idioma de las comunicaciones', name: 'idioma', type: 'select', value: ct ? ct.idioma : 'es', options: Object.entries(T.LANGS) })}
      ${T.field({ label: 'Acepta avisos por WhatsApp', name: 'whatsapp', type: 'switch', value: ct && ct.whatsapp })}</div>
      <fieldset class="f" aria-describedby="ct-msg"><legend>Tipo de contacto <span class="req"></span></legend><div class="radios">${Object.entries(T.CONTACT_TYPES).map(([k, l]) => '<label class="check"><input type="checkbox" name="t_' + k + '" ' + (ct && ct.tipos.includes(k) ? 'checked' : '') + '> ' + l + '</label>').join('')}</div><div class="msg" id="ct-msg" aria-live="polite"></div></fieldset>`,
    foot: '<button class="btn" data-act="close">Cancelar</button><button class="btn p" data-act="ok">Guardar contacto</button>',
    acts: {
      ok(b) {
        const m = b.closest('.modal');
        T.clearErrors(m);
        const d = T.formData(m);
        if (!d.nombre.trim()) return T.fieldError(m.querySelector('[name=nombre]'), 'Escribe el nombre.');
        if (!T.isEmail(d.correo)) return T.fieldError(m.querySelector('[name=correo]'), 'Formato de correo no válido.');
        const tipos = Object.keys(T.CONTACT_TYPES).filter((k) => d['t_' + k]);
        if (!tipos.length) { m.querySelector('#ct-msg').textContent = 'Elige al menos un tipo.'; m.querySelector('[name=t_FACTURACION]').focus(); return; }
        const o = ct || { id: T.uid('ct'), activo: true, rebota: false };
        const prevMail = o.correo;
        Object.assign(o, { nombre: d.nombre.trim(), correo: d.correo.trim(), idioma: d.idioma, whatsapp: d.whatsapp, tipos });
        if (prevMail !== o.correo) o.rebota = false;
        if (!ct) c.contacts.push(o);
        T.timeline(c.id, (ct ? 'Contacto actualizado: ' : 'Contacto añadido: ') + o.nombre);
        T.audit(ct ? 'Modificar contacto' : 'Añadir contacto', 'Cliente ' + c.comercial, o.nombre, prevMail && prevMail !== o.correo ? [{ campo: 'correo', antes: prevMail, despues: o.correo }] : []);
        T.save(); T.closeModal(); T.refresh(); T.toast('Contacto guardado.');
      },
    },
  });
};

/* UI-08 Baja o pausa (se ejecuta en la fecha de efecto) */
T.pauseModal = (c, subId) => {
  const s = c.subs.find((x) => x.id === subId);
  const draw = (m) => {
    const tipo = m.querySelector('[name=tipo]:checked').value;
    m.querySelector('#react').hidden = tipo !== 'PAUSA';
    m.querySelector('#pause-note').innerHTML = tipo === 'PAUSA'
      ? 'Durante la pausa no se generan mensualidades. Las facturas pendientes siguen en recobro (BR-14, BR-15). El día de reactivación se avisa al responsable.'
      : 'Con la baja deja de facturarse desde la fecha de efecto. Las facturas pendientes siguen en recobro y la ficha se conserva (BR-15).';
  };
  T.modal({
    title: 'Baja o pausa de la suscripción',
    body: `<p class="small">${T.esc(c.comercial)} · ${T.esc(s.plan)} · ${T.money(s.precio)} EUR/mes · estado actual ${T.badge(s.estado)}</p>
      <fieldset class="seg-wrap"><legend class="sr">Tipo de cambio</legend><div class="segmented"><label><input type="radio" name="tipo" value="PAUSA" checked data-change="redraw"><span>Pausar</span></label><label><input type="radio" name="tipo" value="BAJA" data-change="redraw"><span>Dar de baja</span></label></div></fieldset>
      <div class="formgrid">${T.field({ label: 'Fecha de efecto', name: 'desde', type: 'date', req: true, value: T.addMonths(T.TODAY.slice(0, 8) + '01', 1), attrs: ' min="' + T.TODAY + '"' })}
      <div id="react">${T.field({ label: 'Fecha prevista de reactivación', name: 'hasta', type: 'date', hint: 'Opcional. Ese día se reactiva y se avisa al responsable.' })}</div></div>
      ${T.field({ label: 'Motivo o causa', name: 'motivo', type: 'textarea', req: true })}
      <div class="alert i"><div id="pause-note"></div></div>`,
    foot: '<button class="btn" data-act="close">Cancelar</button><button class="btn p" data-act="ok">Confirmar</button>',
    onMount: draw,
    acts: {
      redraw: (el) => draw(el.closest('.modal')),
      ok(b) {
        const m = b.closest('.modal');
        T.clearErrors(m);
        const d = T.formData(m);
        if (!d.desde) return T.fieldError(m.querySelector('[name=desde]'), 'Elige la fecha de efecto.');
        if (d.desde < T.TODAY) return T.fieldError(m.querySelector('[name=desde]'), 'La fecha de efecto no puede ser anterior a hoy.');
        if (d.tipo === 'PAUSA' && d.hasta && d.hasta <= d.desde) return T.fieldError(m.querySelector('[name=hasta]'), 'Debe ser posterior a la fecha de efecto.');
        if (!d.motivo.trim()) return T.fieldError(m.querySelector('[name=motivo]'), 'Indica el motivo.');
        const prev = s.estado;
        if (d.tipo === 'PAUSA') { s.pausa = { desde: d.desde, hasta: d.hasta || null, motivo: d.motivo.trim() }; s.baja = null; }
        else { s.baja = { desde: d.desde, motivo: d.motivo.trim() }; s.pausa = null; }
        T.applySchedules(T.TODAY); // si la fecha es hoy, se aplica ya
        T.timeline(c.id, (d.tipo === 'PAUSA' ? 'Pausa' : 'Baja') + ' de ' + s.plan + ' ' + (d.desde > T.TODAY ? 'programada desde ' : 'desde ') + T.dmy(d.desde) + ': ' + d.motivo.trim());
        T.audit(d.tipo === 'PAUSA' ? 'Pausar suscripción' : 'Dar de baja suscripción', 'Cliente ' + c.comercial, d.motivo.trim(), [{ campo: 'estado', antes: prev, despues: s.estado }, { campo: 'fechaEfecto', antes: '', despues: T.dmy(d.desde) }]);
        T.save(); T.closeModal(); T.refresh();
        T.toast(d.desde > T.TODAY ? (d.tipo === 'PAUSA' ? 'Pausa programada.' : 'Baja programada.') : d.tipo === 'PAUSA' ? 'Suscripción en pausa.' : 'Baja registrada.');
      },
    },
  });
};

/* UI-09 Solicitar descuento */
T.discountModal = (c) => {
  const subs = c.subs.filter((s) => s.estado !== 'BAJA');
  if (!subs.length) return T.toast('El cliente no tiene suscripciones a las que aplicar un descuento.', 'err');
  const umbral = T.db.config.umbralDescuento;
  const calc = (m) => {
    const d = T.formData(m);
    const s = subs.find((x) => x.id === d.sub);
    const v = T.num(d.valor);
    const months = d.desde && d.hasta && d.hasta >= d.desde ? Math.max(1, Math.round(T.daysBetween(d.desde, d.hasta) / 30.4)) : 0;
    const price = T.subPrice(s, d.desde || T.TODAY);
    const pct = d.tipo === 'PORCENTAJE' ? v : (v / price) * 100;
    const imp = d.tipo === 'PORCENTAJE' ? ((price * v) / 100) * months : v * months;
    m.querySelector('#disc-info').innerHTML = !Number.isFinite(v) ? '' :
      '<div class="alert ' + (pct > umbral ? 'w' : 'i') + '"><div>' + (pct > umbral
        ? 'Este descuento supera el umbral configurado (' + umbral + ' %). Requiere revisión especial y la decisión final corresponde al Superadministrador.'
        : 'Lo decidirá un Administrador distinto de ti.') + (months ? ' Impacto estimado: <b>' + T.money(imp) + ' EUR</b> (' + months + ' meses).' : '') + '</div></div>';
    m.querySelector('[name=valor]').closest('.f').querySelector('label').textContent = d.tipo === 'PORCENTAJE' ? 'Valor (%)' : 'Valor (EUR/mes)';
    return { s, v, months, pct, imp, d, price };
  };
  T.modal({
    title: 'Solicitar descuento',
    body: `<p class="small">${T.esc(c.comercial)}</p>
      <div class="formgrid">
        ${T.field({ label: 'Tipo de descuento', name: 'tipo', type: 'select', options: [['PORCENTAJE', 'Porcentaje'], ['IMPORTE', 'Importe fijo mensual']], on: 'calc' })}
        ${T.field({ label: 'Valor (%)', name: 'valor', req: true, ph: 'Por ejemplo, 10', on: 'calc', attrs: ' inputmode="decimal"' })}
        ${T.field({ label: 'Vigente desde', name: 'desde', type: 'date', req: true, value: T.db.config.fechaEfecto > T.TODAY ? T.db.config.fechaEfecto : T.addDays(T.TODAY, 1), on: 'calc' })}
        ${T.field({ label: 'Vigente hasta', name: 'hasta', type: 'date', req: true, value: T.addMonths(T.db.config.fechaEfecto > T.TODAY ? T.db.config.fechaEfecto : T.addDays(T.TODAY, 1), 3), on: 'calc' })}
        ${T.field({ label: 'Aplicar a', name: 'sub', type: 'select', cls: 'full', options: subs.map((s) => [s.id, 'Suscripción ' + s.plan + ' (' + T.money(s.precio) + ' EUR/mes)']), on: 'calc' })}
      </div>
      ${T.field({ label: 'Motivo', name: 'motivo', type: 'textarea', req: true })}
      <div id="disc-info" aria-live="polite"></div>`,
    foot: '<button class="btn" data-act="close">Cancelar</button><button class="btn p" data-act="ok">Enviar solicitud</button>',
    acts: {
      calc: (el) => calc(el.closest('.modal')),
      ok(b) {
        const m = b.closest('.modal');
        T.clearErrors(m);
        const r = calc(m);
        if (!Number.isFinite(r.v) || r.v <= 0) return T.fieldError(m.querySelector('[name=valor]'), 'Escribe un valor mayor que cero.');
        if (r.d.tipo === 'PORCENTAJE' && r.v > 100) return T.fieldError(m.querySelector('[name=valor]'), 'No puede superar el 100 %.');
        if (r.d.tipo === 'IMPORTE' && r.v > r.price) return T.fieldError(m.querySelector('[name=valor]'), 'No puede superar el precio de la suscripción.');
        if (!r.d.desde) return T.fieldError(m.querySelector('[name=desde]'), 'Elige la fecha de inicio.');
        if (!r.d.hasta || r.d.hasta < r.d.desde) return T.fieldError(m.querySelector('[name=hasta]'), 'Debe ser posterior a la fecha de inicio.');
        if (!r.d.motivo.trim()) return T.fieldError(m.querySelector('[name=motivo]'), 'Indica el motivo.');
        T.requestApproval({
          tipo: 'DESCUENTO', clientId: c.id, requiereSuper: r.pct > umbral, impacto: T.r2(r.imp),
          resumen: 'Descuento ' + (r.d.tipo === 'PORCENTAJE' ? T.money(r.v).replace(',00', '') + ' %' : T.money(r.v) + ' EUR/mes'),
          payload: { subId: r.s.id, tipo: r.d.tipo, valor: r.v, desde: r.d.desde, hasta: r.d.hasta, motivo: r.d.motivo.trim() },
        });
        T.timeline(c.id, 'Solicitud de descuento enviada a aprobación');
        T.save(); T.closeModal(); T.refresh();
        T.toast('Solicitud enviada. Te avisaremos cuando se decida.');
      },
    },
  });
};

/* ---------- UI-06 Formulario de cliente ---------- */
T.views.clientForm = {
  menu: 'clients',
  render(p) {
    const c = p.id ? T.client(p.id) : null;
    if (p.id && (!c || !T.canSeeClient(c))) return T.empty('Cliente no encontrado', '', '<a class="btn" href="#/clientes">Volver</a>');
    const v = c || { comercial: '', razon: '', nif: '', pais: 'España', domicilio: '', moneda: 'EUR', sector: 'Energía', responsable: T.me().id, condiciones: T.db.config.vencimientoGeneral, inicio: T.TODAY, documento: '', centro: (T.db.costCenters.find((x) => x.activo) || {}).id, contacts: [] };
    const plan = c && c.subs[0] ? c.subs[0] : { plan: 'Plan Pro', precio: 1000 };
    const key = p.id || 'new';
    if (!(T.ui.formKeep && T.ui.formContactsFor === key && T.ui.formContacts)) T.ui.formContacts = JSON.parse(JSON.stringify(c ? v.contacts : []));
    T.ui.formKeep = false;
    T.ui.formContactsFor = key;
    const cts = T.ui.formContacts;
    const users = T.isAdmin() ? T.activeUsers() : [T.me()];
    const centros = T.db.costCenters.filter((x) => x.activo || x.id === v.centro);
    const cancel = T.ui.returnTo || (c ? '#/clientes/' + c.id : '#/clientes');
    const scheduled = c && c.subs[0] ? T.subScheduled(c.subs[0]) : [];
    return `${T.head(c ? 'Editar cliente' : 'Añadir cliente', '<a class="btn" href="' + cancel + '">Cancelar</a><button class="btn p" data-act="save">Guardar cliente</button>',
      '<a href="#/clientes">Clientes</a> / ' + (c ? '<a href="#/clientes/' + c.id + '">' + T.esc(c.comercial) + '</a> / Editar' : 'Añadir cliente'))}
      ${T.ui.returnTo ? '<div class="alert i"><div>Al guardar volverás a la vista previa de la factura.</div></div>' : ''}
      <div id="dup" role="alert"></div>
      <form id="cform" novalidate data-submit="save">
      <div class="grid2">
        <section class="card"><h2>Datos fiscales</h2><div class="formgrid">
          ${T.field({ label: 'Nombre comercial', name: 'comercial', req: true, value: v.comercial })}
          ${T.field({ label: 'Razón social', name: 'razon', req: true, value: v.razon })}
          <div class="f-group">${T.field({ label: 'NIF o identificador fiscal', name: 'nif', value: v.nif, on: 'nifInput', attrs: ' autocapitalize="characters"' })}
          <label class="check small-check"><input type="checkbox" name="sinNif" ${c && !c.nif ? 'checked' : ''}> Aún no lo tengo: guardar sin identificador fiscal</label>
          <div class="hint">Podrás guardar la ficha, pero para emitir facturas tendrás que completar los datos fiscales.</div></div>
          ${T.field({ label: 'País', name: 'pais', type: 'select', req: true, value: v.pais, options: Object.keys(T.COUNTRIES), on: 'country' })}
          ${T.field({ label: 'Domicilio fiscal', name: 'domicilio', value: v.domicilio, cls: 'full', hint: 'Necesario para emitir facturas.' })}
          ${T.field({ label: 'Moneda de trabajo', name: 'moneda', value: v.moneda, dis: true, hint: 'Se completa según el país.' })}
          ${T.field({ label: 'Sector', name: 'sector', type: 'select', value: v.sector, options: T.SECTORS })}
        </div></section>
        <section class="card"><h2>Ficha comercial</h2><div class="formgrid">
          ${T.field({ label: 'Fecha de inicio', name: 'inicio', type: 'date', req: true, value: v.inicio, on: 'prorate' })}
          ${c ? T.field({ label: 'Plan o servicio', name: 'plan', value: plan.plan, dis: true }) : T.field({ label: 'Plan o servicio', name: 'plan', type: 'select', value: plan.plan, options: T.db.config.planes.map((x) => [x.nombre, x.nombre + ' (' + T.money(x.precio) + ' EUR/mes)']), on: 'plan' })}
          ${c ? `<div class="f"><span class="lbl">Tarifa vigente</span><div class="ro">${T.money(plan.precio)} EUR/mes</div><div class="hint">${scheduled.length ? 'Programada: ' + scheduled.map((x) => T.money(x.nuevo) + ' desde ' + T.dmy(x.desde)).join(', ') + '. ' : ''}<button type="button" class="linkbtn" data-act="tariffReview">Solicitar revisión de tarifa</button></div></div>`
            : T.field({ label: 'Tarifa acordada (EUR/mes)', name: 'precio', value: T.money(plan.precio), req: true, on: 'prorate', hint: '<span id="tarifa-note">Coincide con el plan.</span>' })}
          ${T.field({ label: 'Responsable interno', name: 'responsable', type: 'select', value: v.responsable, options: users.map((u) => [u.id, u.name]) })}
          ${T.field({ label: 'Condiciones de pago (días)', name: 'condiciones', type: 'number', value: v.condiciones, req: true, attrs: ' min="0" max="120" inputmode="numeric"' })}
          ${T.field({ label: 'Centro de coste', name: 'centro', type: 'select', value: v.centro, options: centros.map((x) => [x.id, x.nombre + (x.activo ? '' : ' (desactivado)')]) })}
          ${T.field({ label: 'Documento firmado (externo)', name: 'documento', value: v.documento, ph: 'contrato.pdf', cls: 'full' })}
        </div></section>
      </div>
      <section class="card"><h2>${c ? 'Contactos' : 'Contacto de facturación'}</h2>
        ${c ? '' : `<p class="small">Obligatorio: recibirá las facturas y los avisos.</p><div class="formgrid f4">
          ${T.field({ label: 'Nombre', name: 'bNombre', req: true, value: (T.ui.formBilling || {}).bNombre || '' })}
          ${T.field({ label: 'Correo', name: 'bCorreo', type: 'email', req: true, value: (T.ui.formBilling || {}).bCorreo || '' })}
          ${T.field({ label: 'Idioma', name: 'bIdioma', type: 'select', value: (T.ui.formBilling || {}).bIdioma || 'es', options: Object.entries(T.LANGS) })}
          ${T.field({ label: 'WhatsApp', name: 'bWhatsapp', type: 'switch', value: (T.ui.formBilling || {}).bWhatsapp })}</div>
          <h3 class="mt">Otros contactos</h3>`}
        ${T.table([{ h: 'Nombre' }, { h: 'Correo' }, { h: 'Tipo' }, { h: 'Idioma' }, { h: '' }], cts.map((ct, i) => `<tr><td>${T.esc(ct.nombre)}</td><td>${T.esc(ct.correo)}</td><td>${T.ctTypes(ct)}</td><td>${T.LANGS[ct.idioma] || ct.idioma}</td><td class="r"><button type="button" class="btn sm l d" data-act="rmContact" data-i="${i}">Quitar</button></td></tr>`), c ? 'Añade al menos un contacto de facturación.' : 'Sin contactos adicionales.')}
        <div class="formgrid f4 mt" id="newct">
          ${T.field({ label: 'Nombre', name: 'ctNombre', id: 'ctNombre' })}
          ${T.field({ label: 'Correo', name: 'ctCorreo', type: 'email', id: 'ctCorreo' })}
          ${T.field({ label: 'Tipo', name: 'ctTipo', id: 'ctTipo', type: 'select', value: c ? 'FACTURACION' : 'CONTRATACION', options: Object.entries(T.CONTACT_TYPES) })}
          ${T.field({ label: 'Idioma', name: 'ctIdioma', id: 'ctIdioma', type: 'select', options: Object.entries(T.LANGS) })}
        </div>
        <button type="button" class="btn" data-act="addContact">${c ? '+ Añadir contacto' : '+ Añadir otro contacto'}</button>
        <div class="hint" id="ct-pending" aria-live="polite"></div>
      </section>
      ${c ? '' : `<section class="card"><h2>Excepción comercial</h2>
        <fieldset class="seg-wrap"><legend class="sr">Excepción comercial</legend><div class="segmented">${[['NINGUNA', 'Ninguna'], ['INICIO_FUTURO', 'Inicio futuro'], ['PRIMER_MES_GRATIS', 'Primer mes gratis'], ['SIN_PRORRATEO', 'Sin prorrateo']].map(([k, l], i) => '<label><input type="radio" name="excepcion" value="' + k + '" ' + (i ? '' : 'checked') + ' data-change="prorate"><span>' + l + '</span></label>').join('')}</div></fieldset>
        <p class="small">Las excepciones con efecto económico quedan pendientes de aprobación (CU-07, CU-08). Con una fecha de inicio futura el cliente queda «pendiente de activación».</p>
        <div class="alert i" aria-live="polite"><div id="prorate"></div></div></section>`}
      <div class="form-foot"><a class="btn" href="${cancel}">Cancelar</a><button class="btn p" type="submit">Guardar cliente</button></div>
      </form>`;
  },
  mount(root) {
    const f = root.querySelector('#cform');
    if (f && root.querySelector('#prorate')) T.views.clientForm.acts.prorate(f);
    if (f && T.ui.focusField) { const i = f.querySelector('[name="' + T.ui.focusField + '"]'); T.ui.focusField = null; if (i) setTimeout(() => { i.focus(); i.scrollIntoView({ block: 'center' }); }, 50); }
    if (f) f.addEventListener('input', (e) => { if (/^ct/.test(e.target.name || '')) { const p = document.getElementById('ct-pending'); if (p) p.textContent = (f.ctNombre.value || f.ctCorreo.value) ? 'Contacto adicional sin añadir: pulsa «Añadir» para incluirlo.' : ''; } });
  },
  acts: {
    country(el) { el.form.moneda.value = T.COUNTRIES[el.value] || 'EUR'; },
    plan(el) { const p = T.db.config.planes.find((x) => x.nombre === el.value); el.form.precio.value = T.money(p.precio); T.views.clientForm.acts.prorate(el); },
    nifInput(el) { el.value = el.value.toUpperCase().replace(/\s|-/g, ''); },
    prorate(el) {
      const f = el.form || el.closest('form') || document.getElementById('cform');
      const box = document.getElementById('prorate');
      if (!box) return;
      const inicio = f.inicio.value, precio = T.num(f.precio.value);
      const planDef = T.db.config.planes.find((x) => x.nombre === f.plan.value);
      const note = document.getElementById('tarifa-note');
      if (note && planDef) note.innerHTML = !Number.isFinite(precio) ? 'Escribe una tarifa válida.' : precio === planDef.precio ? 'Coincide con el plan.' : '<b>Tarifa vigente al crear el cliente: ' + T.money(planDef.precio) + '</b>. Tarifa solicitada: ' + T.money(precio) + ' (pendiente de aprobación).';
      const exc = (f.querySelector('[name=excepcion]:checked') || {}).value;
      if (!inicio || !Number.isFinite(precio)) { box.textContent = 'Indica la fecha de inicio y la tarifa.'; return; }
      const base = planDef ? planDef.precio : precio;
      const dim = T.daysInMonth(inicio), day = Number(inicio.slice(8));
      const days = dim - day + 1;
      const fut = inicio > T.TODAY ? ' El cliente quedará «pendiente de activación» hasta esa fecha.' : '';
      const which = precio !== base ? ' (se calcula con la tarifa vigente, ' + T.money(base) + ', hasta que se apruebe la solicitada)' : '';
      if (exc === 'PRIMER_MES_GRATIS') box.innerHTML = 'Primer mes gratis: la primera factura será la del mes siguiente al alta (pendiente de aprobación).' + fut;
      else if (exc === 'SIN_PRORRATEO') box.innerHTML = 'Sin prorrateo: el mes de alta no se factura y la primera factura será la del mes siguiente, por el mes completo · <b>' + T.money(base) + ' EUR</b> + impuestos' + which + ' (pendiente de aprobación).' + fut;
      else if (day === 1) box.innerHTML = 'Alta el ' + T.dmy(inicio) + ': se factura el mes completo · <b>' + T.money(base) + ' EUR</b> + impuestos' + which + '.' + fut;
      else box.innerHTML = 'Alta el ' + T.dmy(inicio) + ': se facturan ' + days + ' de ' + dim + ' días · ' + T.money(base) + ' × ' + days + '/' + dim + ' = <b>' + T.money(T.r2((base * days) / dim)) + ' EUR</b> + impuestos' + which + '. Regla única de prorrateo (BR-17).' + fut;
    },
    addContact() {
      const n = document.getElementById('ctNombre'), m = document.getElementById('ctCorreo'), t = document.getElementById('ctTipo'), l = document.getElementById('ctIdioma');
      T.clearErrors(document.getElementById('newct'));
      if (!n.value.trim()) return T.fieldError(n, 'Escribe el nombre.');
      if (!T.isEmail(m.value)) return T.fieldError(m, 'Formato de correo no válido.');
      T.ui.formContacts.push({ id: T.uid('ct'), nombre: n.value.trim(), correo: m.value.trim(), tipos: [t.value], idioma: l.value, whatsapp: false, activo: true, rebota: false });
      T.views.clientForm.keep();
    },
    rmContact(el) { T.ui.formContacts.splice(Number(el.dataset.i), 1); T.views.clientForm.keep(); },
    tariffReview() { T.tariffReviewModal(T.client(T.current.params.id)); },
    openDup(el) { T.ui.formContacts = null; T.go('#/clientes/' + el.dataset.id); },
    focusNif() { document.getElementById('cform').nif.focus(); document.getElementById('dup').innerHTML = ''; },
    save() {
      const form = document.getElementById('cform');
      T.clearErrors(form);
      const d = T.formData(form);
      const p = T.current.params;
      const c = p.id ? T.client(p.id) : null;
      const dup = document.getElementById('dup');
      dup.innerHTML = '';
      const nif = d.nif.trim().toUpperCase();
      if (!d.comercial.trim()) return T.fieldError(form.comercial, 'Escribe el nombre comercial.');
      if (!d.razon.trim()) return T.fieldError(form.razon, 'Escribe la razón social.');
      if (!nif && !d.sinNif) return T.fieldError(form.nif, 'Escribe el NIF o marca «guardar sin identificador fiscal».');
      if (nif && !T.isNif(nif)) return T.fieldError(form.nif, 'Formato de NIF no válido (por ejemplo, B12345678).');
      const other = nif && T.db.clients.find((x) => x.nif === nif && (!c || x.id !== c.id));
      if (other) {
        dup.innerHTML = `<div class="alert e"><div><b>Ya existe un cliente con el NIF ${T.esc(nif)} (${T.esc(T.canSeeClient(other) ? other.comercial : 'de otra cartera')}).</b> No se fusiona nada.
          <div class="acts">${T.canSeeClient(other) ? '<button class="btn sm" data-act="openDup" data-id="' + other.id + '">Abrir ficha existente</button>' : '<span class="small">Está asignado a otro responsable.</span>'}<button class="btn sm" data-act="focusNif">Corregir este formulario</button></div></div></div>`;
        window.scrollTo(0, 0);
        return;
      }
      const precio = c ? null : T.num(d.precio);
      if (!c && !(Number.isFinite(precio) && precio >= 0 && precio <= 1e6)) return T.fieldError(form.precio, 'Escribe una tarifa válida.');
      const cond = Number(d.condiciones);
      if (!(Number.isInteger(cond) && cond >= 0 && cond <= 120)) return T.fieldError(form.condiciones, 'Número entero entre 0 y 120 días.');
      if (!d.inicio) return T.fieldError(form.inicio, 'Elige la fecha de inicio.');
      const cts = T.ui.formContacts.slice();
      if (!c) {
        if (!d.bNombre.trim()) return T.fieldError(form.bNombre, 'Escribe el nombre del contacto de facturación.');
        if (!T.isEmail(d.bCorreo)) return T.fieldError(form.bCorreo, 'Formato de correo no válido.');
        cts.unshift({ id: T.uid('ct'), nombre: d.bNombre.trim(), correo: d.bCorreo.trim(), tipos: ['FACTURACION', 'IMPAGOS'], idioma: d.bIdioma, whatsapp: d.bWhatsapp, activo: true, rebota: false });
      } else if (!cts.some((x) => x.activo && x.tipos.includes('FACTURACION'))) return T.fieldError(form.ctNombre, 'Hace falta al menos un contacto de facturación activo.');
      if ((form.ctNombre.value.trim() || form.ctCorreo.value.trim())) return T.fieldError(form.ctNombre, 'Tienes un contacto adicional sin añadir. Pulsa «Añadir» o borra los campos.');
      const data = {
        comercial: d.comercial.trim(), razon: d.razon.trim(), nif, pais: d.pais, domicilio: d.domicilio.trim(), moneda: T.COUNTRIES[d.pais] || 'EUR',
        sector: d.sector, responsable: d.responsable, condiciones: cond, inicio: d.inicio, documento: d.documento.trim(), centro: d.centro, contacts: cts,
      };
      data.fiscalIncompleto = !nif || !data.domicilio;
      const back = T.ui.returnTo;
      T.ui.returnTo = null;
      if (c) {
        const changes = ['comercial', 'razon', 'nif', 'domicilio', 'pais', 'condiciones', 'responsable', 'centro'].filter((k) => String(c[k]) !== String(data[k]))
          .map((k) => ({ campo: k, antes: k === 'responsable' ? T.uname(c[k]) : String(c[k] ?? ''), despues: k === 'responsable' ? T.uname(data[k]) : String(data[k]) }));
        if (c.responsable !== data.responsable) T.db.tasks.forEach((t) => { if (t.clientId === c.id && !t.hecha) t.responsable = data.responsable; });
        Object.assign(c, data);
        if (c.estado === 'PENDIENTE_ACTIVACION' && c.inicio <= T.TODAY && T.fiscalOk(c)) c.estado = 'ACTIVO';
        T.timeline(c.id, 'Ficha actualizada' + (changes.length ? ' (' + changes.map((x) => x.campo).join(', ') + ')' : ''));
        T.audit('Modificar cliente', 'Cliente ' + c.comercial, '', changes);
        T.ui.formContacts = null;
        T.save(); T.go(back || '#/clientes/' + c.id); T.toast('Cliente guardado.');
      } else {
        const exc = d.excepcion || 'NINGUNA';
        const fut = d.inicio > T.TODAY;
        const planDef = T.db.config.planes.find((x) => x.nombre === d.plan);
        const nc = {
          id: T.uid('c'), ...data, estado: fut || !nif ? 'PENDIENTE_ACTIVACION' : 'ACTIVO', tags: [],
          subs: [{ id: T.uid('sub'), plan: d.plan, precio: planDef ? planDef.precio : precio, estado: fut ? 'PENDIENTE' : 'ACTIVA', desde: d.inicio, descuentos: [], cambios: [] }],
          timeline: [{ fecha: T.TODAY, texto: 'Alta del cliente' + (fut ? ' con inicio futuro (' + T.dmy(d.inicio) + ')' : '') + (!nif ? ' sin identificador fiscal' : '') }],
          excepcion: exc !== 'NINGUNA' ? { tipo: exc, estado: ['PRIMER_MES_GRATIS', 'SIN_PRORRATEO'].includes(exc) ? 'PENDIENTE' : 'APLICADA' } : null,
        };
        T.db.clients.push(nc);
        T.audit('Crear cliente', 'Cliente ' + nc.comercial, nc.nif || 'sin NIF', [{ campo: 'estado', antes: '', despues: nc.estado }]);
        let pendientes = 0;
        if (['PRIMER_MES_GRATIS', 'SIN_PRORRATEO'].includes(exc)) {
          T.requestApproval({ tipo: 'EXCEPCION', clientId: nc.id, resumen: 'Excepción: ' + (exc === 'PRIMER_MES_GRATIS' ? 'primer mes gratis' : 'sin prorrateo'), impacto: exc === 'PRIMER_MES_GRATIS' ? precio : 0, payload: { tipo: exc, motivo: 'Excepción comercial en el alta' } });
          pendientes++;
        }
        if (planDef && precio !== planDef.precio) {
          T.requestApproval({ tipo: 'REVISION_TARIFA', clientId: nc.id, resumen: 'Tarifa acordada ' + T.money(precio) + ' EUR/mes (plan: ' + T.money(planDef.precio) + ')', impacto: Math.abs(planDef.precio - precio) * 12, payload: { subId: nc.subs[0].id, anterior: planDef.precio, nuevo: precio, desde: d.inicio, motivo: 'Tarifa distinta de la del plan en el alta' } });
          pendientes++;
        }
        T.ui.formContacts = null;
        T.save(); T.go('#/clientes/' + nc.id);
        T.toast('Cliente creado.' + (pendientes ? ' ' + pendientes + (pendientes === 1 ? ' solicitud pendiente' : ' solicitudes pendientes') + ' de aprobación.' : ''));
      }
    },
  },
  // Repinta conservando lo escrito en el formulario
  keep() {
    const form = document.getElementById('cform');
    const d = T.formData(form);
    T.ui.formBilling = { bNombre: d.bNombre, bCorreo: d.bCorreo, bIdioma: d.bIdioma, bWhatsapp: d.bWhatsapp };
    T.ui.formKeep = true;
    T.refresh();
    T.ui.formBilling = null;
    const f2 = document.getElementById('cform');
    Object.entries(d).forEach(([k, v]) => {
      if (k.startsWith('ct')) return;
      const radio = f2.querySelector('[name="' + k + '"][type=radio]');
      const el = radio ? f2.querySelector('[name="' + k + '"][value="' + v + '"]') : f2.querySelector('[name="' + k + '"]');
      if (!el) return;
      if (el.type === 'checkbox') el.checked = v; else if (el.type === 'radio') el.checked = true; else el.value = v;
    });
    T.views.clientForm.acts.prorate(f2);
  },
};

T.tariffReviewModal = (c) => {
  const s = c.subs[0];
  if (!s) return T.toast('El cliente no tiene suscripción.', 'err');
  T.modal({
    title: 'Solicitar revisión de tarifa',
    body: `<p class="small">${T.esc(c.comercial)} · ${T.esc(s.plan)} · tarifa vigente ${T.money(s.precio)} EUR/mes</p><div class="formgrid">
      ${T.field({ label: 'Nueva tarifa (EUR/mes)', name: 'nuevo', req: true, attrs: ' inputmode="decimal"' })}${T.field({ label: 'Desde', name: 'desde', type: 'date', req: true, value: T.db.config.fechaEfecto > T.TODAY ? T.db.config.fechaEfecto : T.TODAY, attrs: ' min="' + T.TODAY + '"' })}</div>
      ${T.field({ label: 'Motivo', name: 'motivo', type: 'textarea', req: true })}
      <p class="small">Tabla de tarifas vigente: ${T.db.config.tarifas.map((t, i, a) => (t.hasta ? (i ? 'de ' + T.money(a[i - 1].hasta + 0.01).replace(',00', '') + ' a ' : 'hasta ') + T.money(t.hasta).replace(',00', '') : 'más de ' + T.money(a[i - 1].hasta).replace(',00', '')) + ' → ' + T.money(t.precio)).join(' · ')}</p>`,
    foot: '<button class="btn" data-act="close">Cancelar</button><button class="btn p" data-act="ok">Enviar a aprobación</button>',
    acts: {
      ok(b) {
        const m = b.closest('.modal');
        T.clearErrors(m);
        const d = T.formData(m);
        const v = T.num(d.nuevo);
        if (!(Number.isFinite(v) && v > 0 && v <= 1e6)) return T.fieldError(m.querySelector('[name=nuevo]'), 'Escribe una tarifa válida.');
        if (v === T.subPrice(s, d.desde || T.TODAY)) return T.fieldError(m.querySelector('[name=nuevo]'), 'Es igual a la tarifa vigente en esa fecha.');
        if (!d.desde || d.desde < T.TODAY) return T.fieldError(m.querySelector('[name=desde]'), 'Elige una fecha de hoy en adelante.');
        if (!d.motivo.trim()) return T.fieldError(m.querySelector('[name=motivo]'), 'Indica el motivo.');
        const ant = T.subPrice(s, d.desde);
        T.requestApproval({ tipo: 'REVISION_TARIFA', clientId: c.id, resumen: 'Tarifa ' + T.money(ant) + ' → ' + T.money(v) + ' EUR/mes', impacto: Math.abs(v - ant) * 12, payload: { subId: s.id, anterior: ant, nuevo: v, desde: d.desde, motivo: d.motivo.trim() } });
        T.save(); T.closeModal(); T.toast('Revisión de tarifa enviada a aprobación.');
      },
    },
  });
};

/* ---------- UI-07 Importar CSV ---------- */
const SAMPLE_CSV = [
  ['nombre_comercial', 'razon_social', 'nif', 'pais', 'sector', 'domicilio', 'contacto', 'correo', 'plan', 'factura_numero', 'factura_fecha', 'factura_importe', 'factura_pagado'],
  ['Brisa Eólica S.A.', 'Brisa Eólica S.A.', 'A11111111', 'España', 'Energía', 'Paseo de la Castellana 100, Madrid', 'Carmen Ortiz', 'facturas@brisaeolica.com', 'Plan Business', '', '', '', ''],
  ['Solar Levante', 'Solar Levante S.L.', 'B2222222', 'España', 'Energía', 'C/ Colón 3, Valencia', 'Marc Ferrer', 'admin@solarlevante.es', 'Plan Pro', '', '', '', ''],
  ['Hidro Montes', 'Hidro Montes S.L.', '', 'España', 'Energía', '', 'Sara Pinto', 'sara@hidromontes.es', 'Plan Básico', '', '', '', ''],
  ['Eólica del Ebro', 'Eólica del Ebro S.L.', 'B30000001', 'España', 'Energía', 'C/ Alfonso I 10, Zaragoza', 'Pilar Lasheras', 'pagos@eolicaebro.es', 'Plan Pro', 'HIST-2025-0412', '2025-11-01', '1.210,00', 'sí'],
  ['Turbinas Galaicas', 'Turbinas Galaicas S.A.', 'A30000002', 'España', 'Industria', 'Rúa Real 20, A Coruña', 'Xoán Varela', 'contas@turbinasgalaicas.gal', 'Plan Business', '', '', '', ''],
  ['Atlántico Power', 'Atlántico Power Lda.', 'B30000003', 'Portugal', 'Energía', 'Rua Augusta 50, Lisboa', 'Rui Costa', 'faturas@atlanticopower.pt', 'Plan Pro', '', '', '', ''],
  ['Meseta Renovables', 'Meseta Renovables S.L.', 'B30000004', 'España', 'Energía', 'C/ Santiago 7, Valladolid', 'Álvaro Gil', 'admin@mesetarenov', 'Plan Básico', '', '', '', ''],
  ['Pirineo Eólico', 'Pirineo Eólico S.L.', 'B30000005', 'España', 'Energía', 'Av. Pirineos 4, Huesca', 'Elena Sus', 'facturacion@pirineoeolico.es', 'Plan Pro', 'HIST-2025-0388', '2025-10-01', '605,00', 'no'],
  ['Pirineo Eólico (duplicado)', 'Pirineo Eólico S.L.', 'B30000005', 'España', 'Energía', 'Av. Pirineos 4, Huesca', 'Elena Sus', 'facturacion@pirineoeolico.es', 'Plan Pro', '', '', '', ''],
];
T.views.import = {
  menu: 'clients',
  render() {
    const st = (T.ui.imp = T.ui.imp || { step: 1 });
    const steps = ['Subir archivo', 'Previsualizar y corregir', 'Confirmar', 'Resumen'];
    const head = T.head('Importar clientes por CSV', st.step < 4 ? '<button class="btn" data-act="cancel">Cancelar importación</button>' : '', '<a href="#/clientes">Clientes</a> / Importar CSV') +
      '<ol class="steps" aria-label="Pasos">' + steps.map((s, i) => '<li class="' + (i + 1 === st.step ? 'on' : i + 1 < st.step ? 'ok' : '') + '" ' + (i + 1 === st.step ? 'aria-current="step"' : '') + '>' + (i + 1) + '. ' + s + '</li>').join('') + '</ol>';
    if (st.step === 1) {
      return head + `<section class="card">
        ${st.error ? '<div class="alert e" role="alert"><div>' + T.esc(st.error) + '</div></div>' : ''}
        <div class="drop" id="drop"><p><b>Arrastra aquí un archivo .csv</b> o elígelo desde tu equipo.</p>
          <input type="file" id="csvfile" accept=".csv,text/csv" data-change="file" aria-label="Archivo CSV">
          <p class="small">Columnas: nombre_comercial; razon_social; nif; pais; sector; domicilio; contacto; correo; plan. Opcionales para facturas históricas: factura_numero; factura_fecha (AAAA-MM-DD); factura_importe; factura_pagado (sí/no).</p></div>
        <div class="row mt"><button class="btn" data-act="sample">Descargar CSV de ejemplo</button><button class="btn l" data-act="useSample">Usar el archivo de ejemplo</button></div>
        ${T.field({ label: 'El archivo incluye facturas históricas (se marcarán como migradas, sin avisar al cliente)', name: 'hist', type: 'switch', id: 'hist', value: st.hist })}
      </section>`;
    }
    const rows = st.rows;
    const count = (s) => rows.filter((r) => r.estado === s && !r.excluir).length;
    if (st.step === 2) {
      return head + `<section class="card"><p><b>${T.esc(st.name)}</b> (${rows.length} filas)${st.hist ? ' · con facturas históricas' : ''}</p>
        <div class="kpis mb">${T.kpi('Filas válidas', count('VALIDA'))}${T.kpi('Con error', count('ERROR'), '', count('ERROR') ? 'e' : '')}${T.kpi('Posibles duplicados', count('DUPLICADO'))}${T.kpi('Datos fiscales incompletos', count('DATOS_INCOMPLETOS'))}</div>
        ${T.table([{ h: 'Fila' }, { h: 'Nombre comercial' }, { h: 'NIF' }, { h: 'Correo' }, { h: 'Estado' }, { h: 'Motivo' }, { h: 'Acción' }], rows.map((r, i) => `<tr class="${r.excluir ? 'dim' : ''}">
          <td>${r.fila}</td><td>${T.esc(r.d.nombre_comercial)}</td>
          <td>${r.editing ? '<input type="text" value="' + T.esc(r.d.nif) + '" id="fix-' + i + '" aria-label="NIF corregido de la fila ' + r.fila + '">' : T.esc(r.d.nif || '—')}</td>
          <td>${r.editingMail ? '<input type="text" value="' + T.esc(r.d.correo) + '" id="fixm-' + i + '" aria-label="Correo corregido de la fila ' + r.fila + '">' : T.esc(r.d.correo)}</td>
          <td>${r.excluir ? T.badge('EXCLUIDA') : T.badge(r.estado)}${r.actualizar ? ' <span class="badge i">actualización</span>' : ''}${r.d.factura_numero && st.hist ? ' <span class="badge">factura histórica</span>' : ''}</td><td class="small">${T.esc(r.motivo || '')}</td>
          <td class="cell-acts">${r.excluir ? '<button class="btn sm l" data-act="incl" data-i="' + i + '">Incluir</button>' : (r.editing || r.editingMail ? '<button class="btn sm" data-act="applyFix" data-i="' + i + '">Aplicar</button>' :
            (r.estado === 'DUPLICADO' && r.canUpdate && !r.actualizar ? '<button class="btn sm" data-act="upd" data-i="' + i + '">Marcar como actualización</button>' : '') +
            (r.estado === 'ERROR' && r.fixable ? '<button class="btn sm" data-act="fix" data-i="' + i + '">Corregir</button>' : '') +
            '<button class="btn sm l" data-act="excl" data-i="' + i + '">Excluir</button>')}</td></tr>`))}
        <div class="btnbar end mt">${count('ERROR') ? '<span class="small">Corrige o excluye las filas con error para continuar.</span>' : ''}<button class="btn" data-act="restart">Elegir otro archivo</button><button class="btn p" data-act="toConfirm" ${count('ERROR') ? 'disabled' : ''}>Ir a la confirmación</button></div>
      </section>`;
    }
    const crear = rows.filter((r) => !r.excluir && (r.estado === 'VALIDA' || r.estado === 'DATOS_INCOMPLETOS')).length;
    const act = rows.filter((r) => !r.excluir && r.estado === 'DUPLICADO' && r.actualizar).length;
    const hist = st.hist ? rows.filter((r) => !r.excluir && r.d.factura_numero && (r.estado !== 'DUPLICADO' || r.actualizar)).length : 0;
    const omit = rows.length - crear - act;
    if (st.step === 3) {
      return head + `<section class="card" style="max-width:720px"><h2>Confirmar importación</h2>
        <dl class="dl"><dt>Clientes nuevos</dt><dd>${crear}${count('DATOS_INCOMPLETOS') ? ' (' + count('DATOS_INCOMPLETOS') + ' con datos fiscales incompletos: no se podrá facturar hasta completarlos)' : ''}</dd>
        <dt>Clientes actualizados</dt><dd>${act}</dd><dt>Facturas históricas</dt><dd>${hist} (migradas, sin enviar al cliente)</dd><dt>Filas omitidas</dt><dd>${omit} (excluidas o duplicados sin marcar)</dd>
        <dt>Responsable</dt><dd>${T.esc(T.me().name)}</dd></dl>
        <div class="alert i"><div>Se crearán ${crear} clientes y se actualizará${act === 1 ? '' : 'n'} ${act}. La operación queda registrada en la auditoría.</div></div>
        <div class="btnbar end"><button class="btn" data-act="toStep" data-s="2">Volver</button><button class="btn p" data-act="run">Importar ${crear + act} clientes</button></div></section>`;
    }
    return head + `<section class="card" style="max-width:720px"><h2>Importación completada</h2>
      <div class="alert ok"><div>Se han creado <b>${st.result.created}</b> clientes, se ha${st.result.updated === 1 ? '' : 'n'} actualizado <b>${st.result.updated}</b> y se han migrado <b>${st.result.hist}</b> facturas históricas. ${st.result.skipped} filas omitidas.</div></div>
      <div class="btnbar"><a class="btn p" href="#/clientes" data-act="finish">Ver clientes</a><button class="btn" data-act="restart">Importar otro archivo</button></div></section>`;
  },
  mount(root) {
    const drop = root.querySelector('#drop');
    if (!drop) return;
    ['dragenter', 'dragover'].forEach((e) => drop.addEventListener(e, (ev) => { ev.preventDefault(); drop.classList.add('over'); }));
    ['dragleave', 'drop'].forEach((e) => drop.addEventListener(e, (ev) => { ev.preventDefault(); drop.classList.remove('over'); }));
    drop.addEventListener('drop', (ev) => { const f = ev.dataTransfer.files[0]; if (f) T.views.import.read(f); });
  },
  read(file) {
    if (!/\.csv$/i.test(file.name)) return T.toast('El archivo debe tener extensión .csv', 'err');
    const r = new FileReader();
    r.onload = () => T.views.import.parse(file.name, String(r.result));
    r.readAsText(file, 'utf-8');
  },
  parse(name, text) {
    const st = T.ui.imp;
    const hist = !!(document.getElementById('hist') || {}).checked;
    let rows;
    try { rows = T.parseCsv(text); } catch (e) { st.error = e.message; st.hist = hist; return T.refresh(); }
    if (rows.length < 2) { st.error = 'El archivo está vacío o no tiene cabecera.'; return T.refresh(); }
    const head = rows[0].map((h) => T.norm(h.trim()).replace(/\s+/g, '_'));
    if (!head.includes('nombre_comercial')) { st.error = 'Falta la columna nombre_comercial en la cabecera.'; return T.refresh(); }
    T.ui.imp = { step: 2, name, hist, rows: rows.slice(1).map((r, i) => { const d = {}; head.forEach((h, k) => (d[h] = (r[k] || '').trim())); return { fila: i + 2, d, cols: r.length, expected: head.length }; }) };
    T.views.import.validateAll();
    T.refresh();
  },
  // Valida todas las filas del lote: formato, duplicados en el sistema y dentro del propio archivo, y permisos de cartera.
  validateAll() {
    const st = T.ui.imp;
    const seen = {};
    st.rows.forEach((r) => {
      const d = r.d;
      d.nif = (d.nif || '').toUpperCase().replace(/\s|-/g, '');
      r.estado = 'VALIDA'; r.motivo = ''; r.fixable = false; r.mailErr = false; r.canUpdate = false;
      const ex = d.nif && T.db.clients.find((c) => c.nif === d.nif);
      if (r.cols !== r.expected) { r.estado = 'ERROR'; r.motivo = 'La fila tiene ' + r.cols + ' columnas y la cabecera ' + r.expected; }
      else if (!d.nombre_comercial) { r.estado = 'ERROR'; r.motivo = 'Falta el nombre comercial'; }
      else if (d.nif && !T.isNif(d.nif)) { r.estado = 'ERROR'; r.motivo = 'NIF con formato no válido'; r.fixable = true; }
      else if (d.correo && !T.isEmail(d.correo)) { r.estado = 'ERROR'; r.motivo = 'Correo con formato no válido'; r.mailErr = true; r.fixable = true; }
      else if (st.hist && d.factura_numero && (!/^\d{4}-\d{2}-\d{2}$/.test(d.factura_fecha) || !(T.num(d.factura_importe) > 0))) { r.estado = 'ERROR'; r.motivo = 'Factura histórica incompleta (fecha AAAA-MM-DD e importe)'; }
      else if (st.hist && d.factura_numero && T.invByNum(d.factura_numero)) { r.estado = 'ERROR'; r.motivo = 'Ya existe una factura con el número ' + d.factura_numero; }
      else if (ex && !T.canSeeClient(ex)) { r.estado = 'ERROR'; r.motivo = 'El NIF pertenece a un cliente de otra cartera: no puedes actualizarlo'; }
      else if (ex) { r.estado = 'DUPLICADO'; r.motivo = 'Ya existe un cliente con este NIF'; r.canUpdate = true; }
      else if (d.nif && seen[d.nif] && !r.excluir) { r.estado = 'DUPLICADO'; r.motivo = 'NIF repetido en el archivo (fila ' + seen[d.nif] + ')'; }
      else if (!d.nif) { r.estado = 'DATOS_INCOMPLETOS'; r.motivo = 'Sin identificador fiscal: se importará sin poder facturar'; }
      if (d.nif && !r.excluir && !seen[d.nif] && r.estado !== 'ERROR') seen[d.nif] = r.fila;
      if (!r.canUpdate) r.actualizar = false;
    });
  },
  acts: {
    cancel() { T.ui.imp = null; T.go('#/clientes'); },
    restart() { T.ui.imp = null; T.refresh(); },
    finish() { T.ui.imp = null; },
    file(el) { if (el.files[0]) T.views.import.read(el.files[0]); },
    sample() { T.download('clientes_ejemplo.csv', T.csv(SAMPLE_CSV), 'text/csv;charset=utf-8'); },
    useSample() { T.views.import.parse('clientes_ejemplo.csv', T.csv(SAMPLE_CSV)); },
    excl(el) { T.ui.imp.rows[el.dataset.i].excluir = true; T.views.import.validateAll(); T.refresh(); },
    incl(el) { T.ui.imp.rows[el.dataset.i].excluir = false; T.views.import.validateAll(); T.refresh(); },
    upd(el) { T.ui.imp.rows[el.dataset.i].actualizar = true; T.refresh(); },
    fix(el) { const r = T.ui.imp.rows[el.dataset.i]; if (r.mailErr) r.editingMail = true; else r.editing = true; T.refresh(); const i = document.getElementById((r.mailErr ? 'fixm-' : 'fix-') + el.dataset.i); if (i) i.focus(); },
    applyFix(el) {
      const i = el.dataset.i, r = T.ui.imp.rows[i];
      const n = document.getElementById('fix-' + i), m = document.getElementById('fixm-' + i);
      if (n) r.d.nif = n.value;
      if (m) r.d.correo = m.value.trim();
      r.editing = r.editingMail = false;
      T.views.import.validateAll();
      T.refresh();
    },
    toConfirm() { T.ui.imp.step = 3; T.refresh(); },
    toStep(el) { T.ui.imp.step = Number(el.dataset.s); T.refresh(); },
    run() {
      const st = T.ui.imp, me = T.me();
      T.views.import.validateAll(); // se vuelve a validar al confirmar
      if (st.rows.some((r) => !r.excluir && r.estado === 'ERROR')) { st.step = 2; T.refresh(); return T.toast('Hay filas con error: revísalas antes de importar.', 'err'); }
      let created = 0, updated = 0, hist = 0;
      const addHist = (c, d) => {
        if (!st.hist || !d.factura_numero) return;
        const imp = T.num(d.factura_importe);
        const base = T.r2(imp / 1.21);
        T.db.invoices.push({
          id: T.uid('i'), numero: d.factura_numero, serie: 'HIST', clientId: c.id, tipo: 'PUNTUAL', estado: 'EMITIDA', migrada: true, emision: d.factura_fecha, vencimiento: T.addDays(d.factura_fecha, 30),
          lines: [{ concepto: 'Factura histórica migrada', cantidad: 1, precio: base, descuento: 0, iva: 21, fixedTax: T.r2(imp - base) }], pagado: /^s[ií]|true|1$/i.test(d.factura_pagado) ? imp : 0,
          comms: [], history: [{ fecha: T.TODAY, texto: 'Migrada desde ' + st.name + ' (sin avisar al cliente)' }], recordatorios: { suspendidos: true, motivo: 'Factura migrada', revision: T.addDays(T.TODAY, 30), desde: T.TODAY }, snap: T.snapshot(c), creadoPor: me.id,
        });
        hist++;
      };
      st.rows.forEach((r) => {
        if (r.excluir) return;
        const d = r.d;
        const plan = T.db.config.planes.find((p) => p.nombre === d.plan) || T.db.config.planes[0];
        const contacts = d.correo ? [{ id: T.uid('ct'), nombre: d.contacto || 'Administración', correo: d.correo, tipos: ['FACTURACION'], idioma: 'es', whatsapp: false, activo: true, rebota: false }] : [];
        if (r.estado === 'DUPLICADO' && r.actualizar) {
          const c = T.db.clients.find((x) => x.nif === d.nif);
          if (!c || !T.canSeeClient(c)) return;
          if (d.razon_social) c.razon = d.razon_social;
          if (d.domicilio) c.domicilio = d.domicilio;
          if (d.correo && !c.contacts.find((x) => x.correo === d.correo)) c.contacts.push(...contacts);
          T.timeline(c.id, 'Datos actualizados por importación CSV (' + st.name + ')');
          addHist(c, d);
          updated++;
        } else if (r.estado === 'VALIDA' || r.estado === 'DATOS_INCOMPLETOS') {
          if (d.nif && T.db.clients.find((x) => x.nif === d.nif)) return; // unicidad comprobada de nuevo al aplicar
          const c = {
            id: T.uid('c'), comercial: d.nombre_comercial, razon: d.razon_social || d.nombre_comercial, nif: d.nif, pais: d.pais || 'España', moneda: T.COUNTRIES[d.pais] || 'EUR',
            sector: T.SECTORS.includes(d.sector) ? d.sector : 'Energía', domicilio: d.domicilio || '', responsable: me.id, estado: d.nif ? 'ACTIVO' : 'PENDIENTE_ACTIVACION',
            fiscalIncompleto: !d.nif || !d.domicilio, tags: ['importado'], contacts, condiciones: T.db.config.vencimientoGeneral, inicio: T.TODAY, documento: '', centro: (T.db.costCenters.find((x) => x.activo) || {}).id,
            subs: [{ id: T.uid('sub'), plan: plan.nombre, precio: plan.precio, estado: 'ACTIVA', desde: T.TODAY, descuentos: [], cambios: [] }],
            timeline: [{ fecha: T.TODAY, texto: 'Alta por importación CSV (' + st.name + ', fila ' + r.fila + ')' }],
          };
          T.db.clients.push(c);
          addHist(c, d);
          created++;
        }
      });
      st.result = { created, updated, hist, skipped: st.rows.length - created - updated };
      T.audit('Importar clientes CSV', 'Importación ' + st.name, created + ' creados, ' + updated + ' actualizados, ' + hist + ' facturas históricas', [{ campo: 'filas', antes: '', despues: String(st.rows.length) }]);
      st.step = 4;
      T.save(); T.refresh();
    },
  },
};
// Mantiene la casilla de facturas históricas al volver a pintar el paso 1.
document.addEventListener('change', (e) => { if (e.target.id === 'hist' && T.ui.imp) T.ui.imp.hist = e.target.checked; });

T.route('#/clientes', 'clients');
T.route('#/clientes/nuevo', 'clientForm');
T.route('#/clientes/importar', 'import');
T.route('#/clientes/:id/editar', 'clientForm');
T.route('#/clientes/:id', 'client');
T.route('#/clientes/:id/:tab', 'client');
