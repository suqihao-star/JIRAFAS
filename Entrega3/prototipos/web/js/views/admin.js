/* UI-19 Informes · UI-10 Aprobaciones · UI-20 Panel financiero · UI-21 Objetivos · UI-22 Alertas · UI-23 Plantillas · UI-24 Usuarios · UI-26 Monitorización */
'use strict';

/* ---------- UI-19 Informes ---------- */
// «Cobrado» suma los cobros recibidos; las anulaciones, incobrables y rectificaciones van aparte como ajustes.
T.reportData = (f) => {
  const invs = T.visibleInvoices().filter((i) => i.numero && i.tipo !== 'RECTIFICATIVA').filter((i) => {
    const c = T.client(i.clientId);
    if (f.desde && i.emision < f.desde) return false;
    if (f.hasta && i.emision > f.hasta) return false;
    if (f.cliente && i.clientId !== f.cliente) return false;
    if (f.responsable && c.responsable !== f.responsable) return false;
    if (f.pais && c.pais !== f.pais) return false;
    if (f.sector && c.sector !== f.sector) return false;
    if (f.tipo && i.tipo !== f.tipo) return false;
    if (f.moneda && T.invCurrency(i) !== f.moneda) return false;
    const s = T.invState(i);
    if (f.estado === 'IMPAGADA' && !(T.pending(i) > 0)) return false;
    if (f.estado === 'PAGADA' && s !== 'PAGADA') return false;
    if (f.estado === 'VENCIDA' && !T.isOverdue(i)) return false;
    if (f.estado === 'CERRADA' && !T.CLOSED.includes(i.estado)) return false;
    return true;
  });
  const by = {};
  invs.forEach((i) => {
    const r = (by[i.clientId] = by[i.clientId] || { n: 0, fact: 0, cob: 0, pend: 0, aj: 0 });
    const tot = T.totals(i).total;
    const cob = Math.min(i.pagado || 0, Math.max(tot, i.pagado || 0));
    r.n++; r.fact += tot; r.cob += cob; r.pend += T.pending(i);
    r.aj += T.r2(tot - cob - T.pending(i));
  });
  const rows = Object.entries(by).map(([cid, r]) => ({ cid, ...r, fact: T.r2(r.fact), cob: T.r2(r.cob), pend: T.r2(r.pend), aj: T.r2(r.aj) })).sort((a, b) => b.fact - a.fact);
  const sum = (k) => T.r2(rows.reduce((s, r) => s + r[k], 0));
  return { rows, fact: sum('fact'), cob: sum('cob'), pend: sum('pend'), aj: sum('aj'), n: invs.length };
};
const REP_LABEL = { desde: 'Desde', hasta: 'Hasta', cliente: 'Cliente', responsable: 'Responsable', pais: 'País', sector: 'Sector', estado: 'Estado', tipo: 'Tipo', moneda: 'Moneda' };
const repChip = (k, v) => {
  if (!v) return '';
  const val = k === 'cliente' ? T.cname(v) : k === 'responsable' ? T.uname(v) : k === 'desde' || k === 'hasta' ? T.dmy(v) : { IMPAGADA: 'con importe pendiente', VENCIDA: 'vencidas', PAGADA: 'pagadas', CERRADA: 'anuladas o incobrables', RECURRENTE: 'recurrente', PUNTUAL: 'puntual' }[v] || v;
  return '<span class="chip">' + REP_LABEL[k] + ': ' + T.esc(val) + '</span>';
};
T.views.reports = {
  menu: 'reports',
  render() {
    const me = T.me();
    const st = (T.ui.rep = T.ui.rep || { f: { desde: '2026-10-01', hasta: '2026-11-30', cliente: '', responsable: T.isAdmin() ? '' : me.id, pais: '', sector: '', estado: '', tipo: '', moneda: 'EUR' }, res: null, stale: false });
    const f = st.f;
    const r = st.res;
    const reps = T.db.reports.filter((x) => x.user === me.id || T.isAdmin()).sort((a, b) => b.generado.localeCompare(a.generado));
    return `${T.head('Informes')}
      <section class="card noprint" id="rep-f"><h2>Filtros</h2><div class="grid4">
        ${T.field({ label: 'Desde', name: 'desde', type: 'date', value: f.desde, on: 'stale' })}
        ${T.field({ label: 'Hasta', name: 'hasta', type: 'date', value: f.hasta, on: 'stale' })}
        ${T.field({ label: 'Cliente', name: 'cliente', type: 'select', value: f.cliente, options: [['', 'Todos'], ...T.visibleClients().map((c) => [c.id, c.comercial])], on: 'stale' })}
        ${T.field({ label: 'Responsable', name: 'responsable', type: 'select', value: f.responsable, options: T.isAdmin() ? [['', 'Todos'], ...T.db.users.map((u) => [u.id, u.name])] : [[me.id, me.name]], dis: !T.isAdmin(), on: 'stale' })}
        ${T.field({ label: 'País', name: 'pais', type: 'select', value: f.pais, options: [['', 'Todos'], ...Object.keys(T.COUNTRIES)], on: 'stale' })}
        ${T.field({ label: 'Sector', name: 'sector', type: 'select', value: f.sector, options: [['', 'Todos'], ...T.SECTORS], on: 'stale' })}
        ${T.field({ label: 'Estado de factura', name: 'estado', type: 'select', value: f.estado, options: [['', 'Todos'], ['IMPAGADA', 'Con importe pendiente'], ['VENCIDA', 'Vencidas'], ['PAGADA', 'Pagadas'], ['CERRADA', 'Anuladas o incobrables']], on: 'stale' })}
        ${T.field({ label: 'Tipo', name: 'tipo', type: 'select', value: f.tipo, options: [['', 'Todos'], ['RECURRENTE', 'Recurrente'], ['PUNTUAL', 'Puntual']], on: 'stale' })}
        ${T.field({ label: 'Moneda', name: 'moneda', type: 'select', value: f.moneda, options: [['EUR', 'EUR'], ['GBP', 'GBP'], ['USD', 'USD'], ['MXN', 'MXN']], on: 'stale', hint: 'Cada informe usa una sola moneda (RB-02).' })}
      </div><div class="btnbar end"><button class="btn" data-act="resetF">Restablecer filtros</button><button class="btn p" data-act="gen" id="gen-btn">${r ? 'Actualizar informe' : 'Generar informe'}</button></div></section>
      ${r ? `<section class="card" id="rep-res"><div class="card-h"><h2>Resultado</h2><div class="r noprint"><button class="btn sm" data-act="exp" data-k="CSV">Exportar CSV</button><button class="btn sm" data-act="exp" data-k="PDF">Exportar PDF</button></div></div>
        <div class="chips">${Object.keys(REP_LABEL).map((k) => repChip(k, r.f[k])).join('')}</div>
        <div class="alert w" id="rep-stale" ${st.stale ? '' : 'hidden'}><div>Has cambiado los filtros: este resultado corresponde a los filtros anteriores. Pulsa «Actualizar informe».</div></div>
        <div class="kpis mb">${T.kpi('Facturado', T.money(r.d.fact), r.f.moneda + ' · ' + r.d.n + ' facturas')}${T.kpi('Cobrado', T.money(r.d.cob), r.f.moneda + ' recibidos')}${T.kpi('Pendiente', T.money(r.d.pend), r.f.moneda, r.d.pend > 0 ? 'e' : '')}${T.kpi('Ajustes', T.money(r.d.aj), 'Rectificado, anulado o incobrable')}</div>
        ${T.table([{ h: 'Cliente' }, { h: 'Facturas', r: 1 }, { h: 'Facturado', r: 1 }, { h: 'Cobrado', r: 1 }, { h: 'Pendiente', r: 1 }, { h: 'Ajustes', r: 1 }], r.d.rows.map((x) => `<tr><td>${T.clientLink(x.cid)}</td><td class="r">${x.n}</td><td class="r">${T.money(x.fact)}</td><td class="r">${T.money(x.cob)}</td><td class="r">${T.money(x.pend)}</td><td class="r">${T.money(x.aj)}</td></tr>`), 'No hay facturas con estos filtros. <button class="btn sm l" data-act="resetF">Restablecer filtros</button>')}
        <p class="small">${T.isAdmin() ? 'Incluye todos los clientes que cumplen los filtros.' : 'Solo se incluyen tus clientes asignados.'}</p></section>` : ''}
      <section class="card noprint"><h2>Informes generados</h2>
        ${T.table([{ h: 'Informe' }, { h: 'Generado' }, { h: 'Disponible' }, { h: '' }], reps.map((x) => {
          const left = (x.expMs || 0) - Date.now();
          const vivo = left > 0;
          return `<tr><td>${T.esc(x.nombre)}</td><td>${T.dmHm(x.generado)}</td><td>${vivo ? 'quedan ' + (left > 3600000 ? Math.round(left / 3600000) + ' h' : Math.max(1, Math.round(left / 60000)) + ' min') : T.badge('EXPIRADO')}</td><td class="r"><button class="btn sm" data-act="${vivo ? 'dl' : 'regen'}" data-id="${x.id}">${vivo ? 'Descargar' : 'Regenerar'}</button></td></tr>`;
        }), 'Aún no has generado informes.')}
        <p class="small">Conservación configurable: ${T.db.config.retencionInformes} h (FR-37). Cada descarga se sirve con un enlace autenticado que caduca a la hora (NFR-17, A-03) y comprueba tus permisos.</p></section>`;
  },
  acts: {
    stale(el) {
      const st = T.ui.rep;
      st.f[el.name] = el.value;
      st.stale = !!st.res;
      const s = document.getElementById('rep-stale'); if (s) s.hidden = !st.stale;
      const b = document.getElementById('gen-btn'); if (b) b.classList.toggle('pulse', st.stale);
    },
    resetF() { T.ui.rep = null; T.refresh(); },
    gen() {
      const box = document.getElementById('rep-f');
      T.clearErrors(box);
      const f = { ...T.ui.rep.f, ...T.formData(box) };
      if (!T.isAdmin()) f.responsable = T.me().id;
      if (!f.desde || !f.hasta) return T.fieldError(box.querySelector('[name=' + (f.desde ? 'hasta' : 'desde') + ']'), 'Elige la fecha.');
      if (f.hasta < f.desde) return T.fieldError(box.querySelector('[name=hasta]'), 'Debe ser posterior a «Desde».');
      T.ui.rep.f = f;
      T.ui.rep.res = { f: { ...f }, d: T.reportData(f) };
      T.ui.rep.stale = false;
      T.refresh();
      document.getElementById('rep-res').scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
    exp(el) { T.views.reports.export(T.ui.rep.res.f, el.dataset.k, true); },
    dl(el) {
      const x = T.db.reports.find((r) => r.id === el.dataset.id);
      if (!x || (x.expMs || 0) < Date.now()) { T.toast('El informe ha caducado. Regenéralo.', 'err'); return T.refresh(); }
      if (x.user !== T.me().id && !T.isAdmin()) return T.toast('No tienes permiso para descargar este informe.', 'err');
      T.views.reports.export(x.filtros, x.formato, false, x.nombre.replace(/ \((CSV|PDF)\)$/, ''));
    },
    regen(el) { const x = T.db.reports.find((r) => r.id === el.dataset.id); T.views.reports.export({ moneda: 'EUR', ...x.filtros, ...(T.isAdmin() ? {} : { responsable: T.me().id }) }, x.formato, true, x.nombre.replace(/ \((CSV|PDF)\)$/, '')); },
  },
  export(f, fmt, record, name) {
    const d = T.reportData({ moneda: 'EUR', ...f });
    const nombre = (name || 'Facturación ' + T.dm(f.desde) + '–' + T.dm(f.hasta)) + ' (' + fmt + ')';
    if (fmt === 'CSV') {
      T.download('informe_' + f.desde + '_' + f.hasta + '.csv', T.csv([['Cliente', 'Facturas', 'Facturado', 'Cobrado', 'Pendiente', 'Ajustes'], ...d.rows.map((x) => [T.cname(x.cid), x.n, T.money(x.fact), T.money(x.cob), T.money(x.pend), T.money(x.aj)]), ['TOTAL', d.n, T.money(d.fact), T.money(d.cob), T.money(d.pend), T.money(d.aj)]]), 'text/csv;charset=utf-8');
    } else {
      T.printView(nombre, '<div class="doc"><h2>Informe de facturación</h2><p class="small">' + T.dmy(f.desde) + ' a ' + T.dmy(f.hasta) + ' · ' + (f.moneda || 'EUR') + ' · generado el ' + T.dmyHm(T.now()) + ' por ' + T.esc(T.me().name) + '</p>' +
        '<div class="kpis" style="margin:16px 0">' + T.kpi('Facturado', T.money(d.fact)) + T.kpi('Cobrado', T.money(d.cob)) + T.kpi('Pendiente', T.money(d.pend)) + T.kpi('Ajustes', T.money(d.aj)) + '</div>' +
        '<div class="doc-t"><table><thead><tr><th scope="col">Cliente</th><th scope="col" class="r">Facturas</th><th scope="col" class="r">Facturado</th><th scope="col" class="r">Cobrado</th><th scope="col" class="r">Pendiente</th><th scope="col" class="r">Ajustes</th></tr></thead><tbody>' + d.rows.map((x) => '<tr><td>' + T.esc(T.cname(x.cid)) + '</td><td class="r">' + x.n + '</td><td class="r">' + T.money(x.fact) + '</td><td class="r">' + T.money(x.cob) + '</td><td class="r">' + T.money(x.pend) + '</td><td class="r">' + T.money(x.aj) + '</td></tr>').join('') + '</tbody></table></div></div>');
    }
    if (record) {
      const ms = Date.now();
      T.db.reports.unshift({ id: T.uid('r'), nombre, formato: fmt, generado: T.now(), genMs: ms, expMs: ms + T.db.config.retencionInformes * 3600000, user: T.me().id, filtros: { ...f } });
      T.audit('Exportar informe', 'Informe', nombre, []);
      T.save();
      if (fmt === 'CSV') T.refresh();
    }
    if (fmt === 'CSV') T.toast('Informe CSV descargado.');
  },
};

/* ---------- UI-10 Aprobaciones ---------- */
const apprDetail = (a, forRequester) => {
  const c = T.client(a.clientId);
  const p = a.payload;
  let det = '';
  if (a.tipo === 'DESCUENTO') {
    const s = c.subs.find((x) => x.id === p.subId) || c.subs[0];
    det = `<dl class="dl"><dt>Suscripción</dt><dd>${T.esc(s ? s.plan + ' · ' + T.money(s.precio) + ' EUR/mes' : '—')}</dd><dt>Descuento</dt><dd>${p.tipo === 'PORCENTAJE' ? p.valor + ' %' : T.money(p.valor) + ' EUR/mes'}</dd><dt>Vigencia</dt><dd>${T.dmy(p.desde)} a ${T.dmy(p.hasta)}</dd><dt>Impacto estimado</dt><dd>${T.money(a.impacto)} EUR</dd><dt>Motivo</dt><dd>${T.esc(p.motivo)}</dd></dl>`;
  } else if (a.tipo === 'FACTURA_RETENIDA') {
    const inv = T.inv(p.invId);
    const snap = p.snap || (inv && { tipo: inv.tipo, dias: T.invDays(inv), lines: inv.lines });
    const total = snap ? T.totals({ lines: snap.lines }).total : 0;
    det = `<dl class="dl"><dt>Factura</dt><dd>${snap ? snap.tipo.toLowerCase() : ''} · ${inv ? (forRequester ? '<a href="#/facturas/' + inv.id + '/borrador">ver borrador</a>' : '<a href="#/facturas/' + inv.id + '/emitir">ver vista previa</a>') : '<span class="muted">el borrador se ha eliminado; se muestra la copia guardada</span>'}</dd><dt>Total</dt><dd>${T.money(total)} EUR</dd><dt>Vencimiento</dt><dd>${snap ? snap.dias : '—'} días (habitual: ${c.condiciones})</dd><dt>Motivo de retención</dt><dd>${T.esc(p.motivo)}</dd></dl>
      ${snap ? T.table([{ h: 'Concepto' }, { h: 'Importe', r: 1 }], snap.lines.map((l) => '<tr><td>' + T.esc(l.concepto) + '</td><td class="r">' + T.money(T.lineBase(l)) + '</td></tr>'), '', 'keep') : ''}`;
  } else if (a.tipo === 'REVISION_TARIFA') {
    det = `<dl class="dl"><dt>Tarifa actual</dt><dd>${T.money(p.anterior)} EUR/mes</dd><dt>Nueva tarifa</dt><dd>${T.money(p.nuevo)} EUR/mes</dd><dt>Desde</dt><dd>${T.dmy(p.desde)}${p.desde > T.TODAY ? ' (programada)' : ''}</dd><dt>Impacto anual</dt><dd>${T.money(a.impacto)} EUR</dd><dt>Motivo</dt><dd>${T.esc(p.motivo)}</dd></dl>`;
  } else if (a.tipo === 'OPERACION_FACTURA') {
    const inv = T.inv(p.invId);
    det = `<dl class="dl"><dt>Factura</dt><dd>${inv ? T.invLink(inv) + ' · vigente ' + T.money(T.netTotal(inv)) + ' EUR · pendiente ' + T.money(T.pending(inv)) : '—'}</dd><dt>Operación</dt><dd>${{ RECTIFICAR: 'Rectificar', ANULAR: 'Anular', INCOBRABLE: 'Declarar incobrable', CANCELAR: 'Cancelar deuda' }[p.op]}</dd>
      ${p.nuevas && inv ? '<dt>Nuevos precios</dt><dd>' + p.nuevas.map((n, i) => T.esc(n.concepto) + ': <span class="diff-old">' + T.money(T.effPrice(inv, i)) + '</span> → <span class="diff-new">' + T.money(n.precio) + '</span>').join('<br>') + '</dd>' : ''}
      <dt>Motivo</dt><dd>${T.esc(p.motivo)}</dd></dl>`;
  } else det = `<dl class="dl"><dt>Excepción</dt><dd>${p.tipo === 'PRIMER_MES_GRATIS' ? 'Primer mes gratis' : 'Sin prorrateo'}</dd><dt>Motivo</dt><dd>${T.esc(p.motivo)}</dd></dl>`;
  const dec = a.decision;
  return `<p class="small">Solicitado por ${T.esc(T.uname(a.solicitante))} el ${T.dmy(a.fecha)} · ${T.APPROVAL_TYPES[a.tipo]}</p>${det}
    ${a.requiereSuper && T.isOpenAppr(a) ? '<div class="alert w"><div>Supera el umbral (' + T.db.config.umbralDescuento + ' %): la decisión final corresponde al Superadministrador.</div></div>' : ''}
    ${(a.hilo || []).length ? '<h3 class="mt">Conversación</h3>' + a.hilo.map((x) => '<div class="comment"><span class="av sm" aria-hidden="true">' + T.initials(T.uname(x.autor)) + '</span><div><span class="who">' + T.esc(T.uname(x.autor)) + '</span><span class="when">' + T.dmHm(x.fecha) + '</span><div>' + T.esc(x.texto) + '</div></div></div>').join('') : ''}
    ${dec && dec.accion !== 'INFO' ? '<div class="alert ' + (a.estado.startsWith('APROBADA') ? 'ok' : a.estado === 'RECHAZADA' ? 'e' : 'i') + '"><div><b>' + T.esc(T.uname(dec.por)) + '</b> · ' + T.dmyHm(dec.fecha) + (dec.motivo ? ' · «' + T.esc(dec.motivo) + '»' : '') + (dec.condicion ? '<br>Condición: ' + T.esc(dec.condicion) : '') + '</div></div>' : ''}`;
};
T.views.approvals = {
  menu: 'approvals',
  list() {
    const st = (T.ui.apr = T.ui.apr || { bandeja: 'PENDIENTES', tipo: '', puedo: false });
    let list = T.db.approvals.filter((a) => (st.bandeja === 'RESUELTAS' ? !T.isOpenAppr(a) : st.bandeja === 'ESCALADAS' ? a.estado === 'ESCALADA' : T.isOpenAppr(a)));
    if (st.tipo) list = list.filter((a) => a.tipo === st.tipo);
    if (st.puedo) list = list.filter((a) => T.allowedActions(a).length);
    return list.sort((a, b) => b.fecha.localeCompare(a.fecha));
  },
  render(p) {
    const st = (T.ui.apr = T.ui.apr || { bandeja: 'PENDIENTES', tipo: '', puedo: false });
    const open = T.db.approvals.filter(T.isOpenAppr);
    const list = this.list();
    const sel = p.id ? T.appr(p.id) : list[0];
    const can = open.filter((a) => T.allowedActions(a).length).length;
    return `${T.head('Aprobaciones')}${T.tabs([['PENDIENTES', 'Pendientes', open.length], ['ESCALADAS', 'Escaladas', open.filter((a) => a.estado === 'ESCALADA').length], ['RESUELTAS', 'Resueltas']], st.bandeja, 'tab', 'Bandejas de aprobaciones')}
      <div class="toolbar">${T.field({ label: 'Tipo de solicitud', name: 'tipo', type: 'select', value: st.tipo, options: [['', 'Todos'], ...Object.entries(T.APPROVAL_TYPES)], on: 'f' }).replace('class="f "', 'class="f" style="margin:0;min-width:220px"')}
        <label class="check"><input type="checkbox" class="sw" role="switch" name="puedo" data-change="f" ${st.puedo ? 'checked' : ''}> Solo las que puedo decidir <span class="tcount">${can}</span></label></div>
      <div class="split">
        <section class="card">${T.table([{ h: 'Solicitud' }, { h: 'Cliente' }, { h: 'Solicitante' }, { h: 'Fecha' }, { h: 'Estado' }],
          list.map((a) => `<tr class="${sel && sel.id === a.id ? 'sel' : ''}"><td><a href="#/aprobaciones/${a.id}" ${sel && sel.id === a.id ? 'aria-current="true"' : ''}>${T.esc(a.resumen)}</a><div class="small">${T.APPROVAL_TYPES[a.tipo]}</div></td><td>${T.esc(T.cname(a.clientId))}</td><td>${T.esc(T.uname(a.solicitante))}</td><td>${T.dm(a.fecha)}</td><td>${T.badge(a.estado)}${a.requiereSuper && T.isOpenAppr(a) ? ' <span class="badge w">supera umbral</span>' : ''}</td></tr>`), 'No hay solicitudes en esta bandeja.')}</section>
        ${sel ? this.detail(sel) : ''}
      </div>`;
  },
  detail(a) {
    const acts = T.allowedActions(a);
    const can = T.canDecide(a);
    const L = { APROBAR: 'Aprobar', CONDICION: 'Aprobar con condición', RECHAZAR: 'Rechazar', INFO: 'Solicitar información', ESCALAR: 'Escalar al Superadministrador' };
    return `<section class="card" id="apd" aria-labelledby="apd-h"><div class="card-h"><h2 id="apd-h" tabindex="-1">${T.esc(a.resumen)} · ${T.esc(T.cname(a.clientId))}</h2><div class="r">${T.badge(a.estado)}</div></div>
      ${apprDetail(a, false)}
      ${T.isOpenAppr(a) ? (acts.length ? `<hr><p class="small"><b>Efecto si se aprueba:</b> ${T.esc(T.EFFECT(a))}</p>
        <div class="btnbar">${acts.map((k) => '<button class="btn ' + (k === 'APROBAR' ? 'p' : k === 'RECHAZAR' ? 'd' : '') + '" data-act="decide" data-k="' + k + '">' + L[k] + '</button>').join('')}</div>
        ${!can.ok ? '<p class="small">' + T.esc(can.why) + '</p>' : ''}` : '<div class="alert i"><div>' + T.esc(can.why) + '</div></div>') : ''}
    </section>`;
  },
  mount(root) { const d = root.querySelector('#apd'); if (d && T.current.params.id && window.innerWidth < 1180) d.scrollIntoView({ block: 'start' }); },
  acts: {
    tab(el) { T.ui.apr.bandeja = el.dataset.k; T.go('#/aprobaciones'); T.refresh(); },
    f(el) { T.ui.apr[el.name] = el.type === 'checkbox' ? el.checked : el.value; T.go('#/aprobaciones'); T.refresh(); },
    decide(el) {
      const id = T.current.params.id || (T.views.approvals.list()[0] || {}).id;
      const a = T.appr(id);
      const k = el.dataset.k;
      const need = { RECHAZAR: 'Motivo del rechazo', INFO: 'Qué información necesitas', CONDICION: 'Motivo de la decisión' }[k];
      const titles = { APROBAR: 'Aprobar solicitud', CONDICION: 'Aprobar y registrar una condición', RECHAZAR: 'Rechazar solicitud', INFO: 'Solicitar información', ESCALAR: 'Escalar al Superadministrador' };
      T.modal({
        title: titles[k],
        body: `<p><b>${T.esc(a.resumen)}</b> · ${T.esc(T.cname(a.clientId))}</p>
          <div class="alert ${k === 'RECHAZAR' ? 'e' : 'i'}"><div>${k === 'APROBAR' || k === 'CONDICION' ? T.esc(T.EFFECT(a)) : k === 'RECHAZAR' ? 'La solicitud se cerrará sin efecto' + (a.tipo === 'FACTURA_RETENIDA' ? ' y la factura volverá a borrador' : '') + '.' : k === 'INFO' ? 'La solicitud quedará en espera hasta que ' + T.esc(T.uname(a.solicitante)) + ' responda.' : 'La decidirá el Superadministrador.'}</div></div>
          ${k === 'CONDICION' ? T.field({ label: 'Condición', name: 'condicion', req: true, ph: 'Por ejemplo, revisar el descuento en marzo', hint: 'Se aplica la aprobación ahora y se crea una tarea para que ' + T.esc(T.uname(a.solicitante)) + ' cumpla la condición en 30 días.' }) : ''}
          ${T.field({ label: need || 'Comentario (opcional)', name: 'motivo', type: 'textarea', req: !!need })}`,
        foot: '<button class="btn" data-act="close">Cancelar</button><button class="btn ' + (k === 'RECHAZAR' ? 'dp' : 'p') + '" data-act="ok">' + ({ APROBAR: 'Aprobar', CONDICION: 'Aprobar con condición', RECHAZAR: 'Rechazar', INFO: 'Enviar petición', ESCALAR: 'Escalar' })[k] + '</button>',
        acts: {
          ok(b) {
            const m = b.closest('.modal');
            T.clearErrors(m);
            const d = T.formData(m);
            if (k === 'CONDICION' && !(d.condicion || '').trim()) return T.fieldError(m.querySelector('[name=condicion]'), 'Escribe la condición.');
            if (need && !d.motivo.trim()) return T.fieldError(m.querySelector('[name=motivo]'), 'Este campo es obligatorio.');
            try { T.decide(a, k, d.motivo.trim(), (d.condicion || '').trim()); } catch (e) { return T.toast(e.message, 'err'); }
            T.closeModal();
            const next = T.views.approvals.list().find((x) => x.id !== a.id && T.allowedActions(x).length);
            T.toast({ APROBAR: 'Solicitud aprobada.', CONDICION: 'Aprobada con condición.', RECHAZAR: 'Solicitud rechazada.', ESCALAR: 'Escalada al Superadministrador.', INFO: 'Información solicitada.' }[k]);
            if (next) T.modal({ title: 'Siguiente solicitud', body: '<p>Te queda <b>' + T.esc(next.resumen) + '</b> de ' + T.esc(T.cname(next.clientId)) + '.</p>', foot: '<button class="btn" data-act="close">Quedarme aquí</button><a class="btn p" href="#/aprobaciones/' + next.id + '">Ver siguiente solicitud pendiente</a>', initial: '.m-foot .btn.p' });
            T.refresh();
          },
        },
      });
    },
  },
};
// Vista del solicitante: seguimiento de su solicitud y respuesta a «Solicitar información».
T.views.request = {
  menu: 'daily',
  render(p) {
    const a = T.appr(p.id);
    if (!a) return T.empty('Solicitud no encontrada', '', '<a class="btn" href="#/trabajo">Volver</a>');
    if (a.solicitante !== T.me().id && !T.isAdmin()) return T.empty('Sin permiso', 'Solo quien hizo la solicitud o un Administrador pueden verla.', '<a class="btn" href="#/trabajo">Volver</a>');
    if (T.isAdmin() && a.solicitante !== T.me().id) { setTimeout(() => location.replace('#/aprobaciones/' + a.id)); return ''; }
    const waiting = a.estado === 'INFO_SOLICITADA';
    return `${T.head(T.esc(a.resumen), '', '<a href="#/trabajo">Trabajo diario</a> / Mi solicitud', T.badge(a.estado) + ' ' + T.clientLink(a.clientId))}
      <section class="card" style="max-width:820px">${apprDetail(a, true)}
        ${waiting ? `<hr><h3>Responder</h3>${T.field({ label: 'Tu respuesta', name: 'resp', type: 'textarea', req: true })}
          <div class="btnbar">${a.tipo === 'FACTURA_RETENIDA' ? '<button class="btn" data-act="reply" data-k="retirar">Retirar y volver a borrador</button>' : '<button class="btn" data-act="reply" data-k="retirar">Retirar la solicitud</button>'}<button class="btn p" data-act="reply" data-k="enviar">Enviar respuesta</button></div>` : T.isOpenAppr(a) ? '<p class="small">Pendiente de decisión. Te avisaremos cuando se resuelva.</p>' : ''}
        ${a.estado.startsWith('APROBADA') && a.tipo === 'FACTURA_RETENIDA' && T.inv(a.payload.invId) && !T.inv(a.payload.invId).numero ? '<div class="btnbar"><a class="btn p" href="#/facturas/' + a.payload.invId + '/emitir">Emitir la factura</a></div>' : ''}
      </section>`;
  },
  acts: {
    reply(el) {
      const a = T.appr(T.current.params.id);
      const ta = document.querySelector('[name=resp]');
      const retirar = el.dataset.k === 'retirar';
      if (!retirar && !ta.value.trim()) return T.fieldError(ta, 'Escribe tu respuesta.');
      T.replyInfo(a, ta.value.trim() || 'Solicitud retirada para corregirla.', retirar);
      T.refresh();
      T.toast(retirar ? 'Solicitud retirada.' : 'Respuesta enviada.');
      if (retirar && a.tipo === 'FACTURA_RETENIDA') T.go('#/facturas/' + a.payload.invId + '/borrador');
    },
  },
};

/* ---------- UI-20 Panel financiero ---------- */
const fmtK = (v) => (v >= 1000 ? T.money(v / 1000).replace(/,(\d)\d$/, ',$1').replace(/,0$/, '') + ' mil' : T.money(v).replace(/,00$/, ''));
T.views.dashboard = {
  menu: 'dashboard',
  render() {
    const ym = T.ui.dashYm || T.TODAY.slice(0, 7);
    const months = [];
    for (let i = 5; i >= 0; i--) months.push(T.addMonths(T.TODAY.slice(0, 8) + '01', -i).slice(0, 7));
    const emitted = T.db.invoices.filter((i) => i.numero && T.invCurrency(i) === 'EUR');
    const inMonth = emitted.filter((i) => i.emision.startsWith(ym));
    const fact = T.r2(inMonth.reduce((s, i) => s + T.totals(i).total, 0));
    const movMonth = T.db.movements.filter((m) => m.fecha.startsWith(ym) && m.asignaciones.length);
    const cobr = T.r2(movMonth.reduce((s, m) => s + T.movAssigned(m), 0));
    const pendAll = emitted.filter((i) => T.pending(i) > 0);
    const pend = T.r2(pendAll.reduce((s, i) => s + T.pending(i), 0));
    const venc = emitted.filter(T.isOverdue).sort((a, b) => a.vencimiento.localeCompare(b.vencimiento));
    const vencT = T.r2(venc.reduce((s, i) => s + T.pending(i), 0));
    const obj = T.db.objectives.find((o) => o.periodo === ym);
    const pct = obj ? Math.round((fact / obj.valor) * 100) : null;
    const series = months.map((m) => T.r2(emitted.filter((i) => i.emision.startsWith(m)).reduce((s, i) => s + T.totals(i).total, 0)));
    const max = Math.max(...series, 1);
    const detail = T.ui.dashDetail;
    const ageing = [['0–15 días', 0, 15], ['16–30 días', 16, 30], ['31–60 días', 31, 60], ['Más de 60', 61, 99999]].map(([l, a, b]) => {
      const xs = venc.filter((i) => { const d = T.daysBetween(i.vencimiento, T.TODAY); return d >= a && d <= b; });
      return { l, n: xs.length, t: T.r2(xs.reduce((s, i) => s + T.pending(i), 0)) };
    });
    const k = (key) => ({ act: 'det', k: key, expanded: detail === key, controls: 'dash-det' });
    return `${T.head('Panel financiero')}
      <div class="toolbar">${T.field({ label: 'Periodo', name: 'ym', type: 'select', value: ym, options: months.slice().reverse().map((m) => [m, T.monthName(m)]), on: 'ym' }).replace('class="f "', 'class="f" style="margin:0;min-width:200px"')}
        <span class="small">Empresa: <b>TurbineH S.L.</b> · Moneda: <b>EUR</b> (solo facturas en EUR; cada factura conserva su moneda, RB-02)</span></div>
      <h2 class="section-h">Actividad de ${T.monthName(ym).toLowerCase()}</h2>
      <div class="kpis two">
        ${T.kpi('Facturado', T.money(fact) + ' €', inMonth.length + ' facturas emitidas', detail === 'fact' ? 'sel' : '', k('fact'))}
        ${T.kpi('Cobrado', T.money(cobr) + ' €', movMonth.length + ' cobros conciliados', detail === 'cob' ? 'sel' : '', k('cob'))}
      </div>
      <h2 class="section-h">Cartera a ${T.dmy(T.TODAY)}</h2>
      <div class="kpis two">
        ${T.kpi('Pendiente de cobro', T.money(pend) + ' €', pendAll.length + ' facturas', detail === 'pend' ? 'sel' : '', k('pend'))}
        ${T.kpi('Vencido', T.money(vencT) + ' €', venc.length + ' facturas', 'e ' + (detail === 'venc' ? 'sel' : ''), k('venc'))}
      </div>
      <div id="dash-det">${detail ? T.views.dashboard.detail(detail, { inMonth, venc, pendAll, movMonth }) : '<p class="small">Pulsa una cifra para ver su desglose.</p>'}</div>
      <div class="grid2">
        <section class="card"><h2 id="obj-h">Objetivo de ${T.monthName(ym).toLowerCase()}</h2>${obj ? `<p>Objetivo ${T.money(obj.valor)} € · alcanzado <b>${pct} %</b></p><div class="bar" role="progressbar" aria-labelledby="obj-h" aria-valuenow="${Math.min(100, pct)}" aria-valuemin="0" aria-valuemax="100" aria-valuetext="${pct} % del objetivo"><i style="width:${Math.min(100, pct)}%"></i></div><p class="small">Faltan ${T.money(Math.max(0, obj.valor - fact))} €. Es un dato informativo: no altera facturas.</p>` : '<p class="muted">No hay objetivo para este periodo. <a class="ul" href="#/objetivos">Definir objetivo</a></p>'}
          <h3 class="mt">Antigüedad de la deuda vencida</h3>${T.table([{ h: 'Tramo' }, { h: 'Facturas', r: 1 }, { h: 'Importe', r: 1 }], ageing.map((x) => '<tr><td>' + x.l + '</td><td class="r">' + x.n + '</td><td class="r">' + T.money(x.t) + '</td></tr>'), '', 'keep')}</section>
        <section class="card"><h2>Facturación de los últimos 6 meses</h2>
          <div class="chart" role="list" aria-label="Facturación mensual en euros">${series.map((v, i) => `<div class="col" role="listitem" tabindex="0" aria-label="${T.monthName(months[i])}: ${T.money(v)} euros"><small>${fmtK(v)}</small><i class="${months[i] === ym ? 'cur' : ''} ${v ? '' : 'zero'}" style="height:${v ? Math.max(2, (v / max) * 85) : 0}%"></i></div>`).join('')}</div>
          <div class="chart-x">${months.map((m) => '<span class="' + (m === ym ? 'cur' : '') + '">' + T.MONTHS[Number(m.slice(5)) - 1].slice(0, 3) + '</span>').join('')}</div></section>
      </div>`;
  },
  detail(k, d) {
    const rows = (list, dateLbl, dateFn, amt) => T.table([{ h: 'Factura' }, { h: 'Cliente' }, { h: dateLbl }, { h: 'Importe', r: 1 }], list.map((i) => `<tr><td>${T.invLink(i)}</td><td>${T.esc(T.cname(i.clientId))}</td><td>${dateFn(i)}</td><td class="r">${T.money(amt(i))}</td></tr>`));
    const title = { fact: 'Desglose de «Facturado» (' + d.inMonth.length + ' facturas)', cob: 'Desglose de «Cobrado»', pend: 'Desglose de «Pendiente» (' + d.pendAll.length + ' facturas)', venc: 'Desglose de «Vencido» (' + d.venc.length + ' facturas)' }[k];
    let body;
    if (k === 'fact') body = rows(d.inMonth, 'Emitida', (i) => T.dm(i.emision), (i) => T.totals(i).total);
    else if (k === 'venc') body = rows(d.venc, 'Vencida desde', (i) => T.dm(i.vencimiento), T.pending);
    else if (k === 'pend') body = rows(d.pendAll.slice().sort((a, b) => a.vencimiento.localeCompare(b.vencimiento)), 'Vence', (i) => T.dm(i.vencimiento), T.pending);
    else body = T.table([{ h: 'Fecha' }, { h: 'Fuente' }, { h: 'Facturas' }, { h: 'Importe', r: 1 }], d.movMonth.map((m) => `<tr><td>${T.dm(m.fecha)}</td><td>${m.fuente}</td><td>${m.asignaciones.map((a) => T.invLink(T.inv(a.invId))).join(', ')}</td><td class="r">${T.money(T.movAssigned(m))}</td></tr>`));
    return '<section class="card"><div class="card-h"><h2>' + title + '</h2><div class="r"><button class="btn sm" data-act="det" data-k="' + k + '">Cerrar desglose</button></div></div>' + body + '</section>';
  },
  acts: {
    ym(el) { T.ui.dashYm = el.value; T.refresh(); },
    det(el) { T.ui.dashDetail = el.dataset.k === T.ui.dashDetail ? '' : el.dataset.k; T.refresh(); },
  },
};

/* ---------- UI-21 Objetivos y centros de coste ---------- */
T.views.objectives = {
  menu: 'objectives',
  render() {
    const cc = T.db.costCenters;
    const assoc = (id) => T.db.clients.filter((c) => c.centro === id).length;
    return `${T.head('Objetivos y centros de coste')}
      <div class="grid2">
        <section class="card"><div class="card-h"><h2>Objetivos de facturación</h2><div class="r"><button class="btn sm" data-act="newObj">+ Nuevo periodo</button></div></div>
          ${T.table([{ h: 'Periodo' }, { h: 'Valor', r: 1 }, { h: 'Modificado por' }, { h: '' }], T.db.objectives.slice().sort((a, b) => a.periodo.localeCompare(b.periodo)).map((o) => `<tr><td>${T.monthName(o.periodo)}</td><td class="r">${T.money(o.valor)} EUR</td><td>${T.esc(T.uname(o.por))} · ${T.dm(o.fecha)}</td><td class="r"><button class="btn sm l" data-act="editObj" data-p="${o.periodo}">Modificar</button></td></tr>`))}
          <p class="small">Solo informativo: no altera facturas.</p></section>
        <section class="card"><div class="card-h"><h2>Centros de coste y proyectos</h2><div class="r"><button class="btn sm" data-act="newCc">+ Nuevo centro o proyecto</button></div></div>
          ${T.table([{ h: 'Nombre' }, { h: 'Tipo' }, { h: 'Activo' }, { h: 'Asociados', r: 1 }, { h: '' }], cc.map((x) => `<tr class="${x.activo ? '' : 'dim'}"><td>${T.esc(x.nombre)}</td><td>${x.tipo === 'PROYECTO' ? 'Proyecto' : 'Centro de coste'}</td><td>${x.activo ? 'Sí' : 'No'}</td><td class="r">${assoc(x.id)} clientes</td>
            <td class="r nowrap"><button class="btn sm l" data-act="renCc" data-id="${x.id}">Renombrar</button> <button class="btn sm l" data-act="togCc" data-id="${x.id}">${x.activo ? 'Desactivar' : 'Activar'}</button> ${assoc(x.id) ? '' : '<button class="btn sm l d" data-act="delCc" data-id="' + x.id + '">Eliminar</button>'}</td></tr>`))}
          <p class="small">Un centro con clientes asociados no se puede eliminar: puedes desactivarlo y el histórico se conserva (las fichas mantienen su centro).</p></section>
      </div>`;
  },
  objModal(o) {
    T.modal({
      title: o ? 'Nuevo valor para ' + T.monthName(o.periodo) : 'Nuevo objetivo',
      body: (o ? '' : T.field({ label: 'Periodo', name: 'periodo', type: 'month', req: true, value: T.addMonths(T.TODAY, 2).slice(0, 7) })) + T.field({ label: 'Valor (EUR)', name: 'valor', req: true, value: o ? T.money(o.valor) : '', hint: o ? 'Anterior: ' + T.money(o.valor) + ' EUR. Solo informativo: no altera facturas.' : '', attrs: ' inputmode="decimal"' }),
      foot: '<button class="btn" data-act="close">Cancelar</button><button class="btn p" data-act="ok">Guardar objetivo</button>',
      acts: {
        ok(b) {
          const m = b.closest('.modal');
          T.clearErrors(m);
          const d = T.formData(m);
          const v = T.numIn(d.valor, 1, 1e10);
          if (!Number.isFinite(v)) return T.fieldError(m.querySelector('[name=valor]'), 'Escribe un valor mayor que cero.');
          if (o) {
            T.audit('Modificar objetivo', 'Objetivo ' + o.periodo, '', [{ campo: 'valor', antes: T.money(o.valor), despues: T.money(v) }]);
            Object.assign(o, { valor: v, por: T.me().id, fecha: T.TODAY });
          } else {
            if (!/^\d{4}-\d{2}$/.test(d.periodo)) return T.fieldError(m.querySelector('[name=periodo]'), 'Elige el periodo (AAAA-MM).');
            if (T.db.objectives.find((x) => x.periodo === d.periodo)) return T.fieldError(m.querySelector('[name=periodo]'), 'Ya existe un objetivo para ese periodo.');
            T.db.objectives.push({ periodo: d.periodo, valor: v, por: T.me().id, fecha: T.TODAY });
            T.audit('Crear objetivo', 'Objetivo ' + d.periodo, T.money(v), []);
          }
          T.save(); T.closeModal(); T.refresh(); T.toast('Objetivo guardado.');
        },
      },
    });
  },
  acts: {
    newObj() { T.views.objectives.objModal(null); },
    editObj(el) { T.views.objectives.objModal(T.db.objectives.find((o) => o.periodo === el.dataset.p)); },
    newCc() {
      T.modal({
        title: 'Nuevo centro o proyecto',
        body: T.field({ label: 'Nombre', name: 'nombre', req: true }) + T.field({ label: 'Tipo', name: 'tipo', type: 'select', options: [['CENTRO_COSTE', 'Centro de coste'], ['PROYECTO', 'Proyecto']] }),
        foot: '<button class="btn" data-act="close">Cancelar</button><button class="btn p" data-act="ok">Crear</button>',
        acts: { ok(b) {
          const m = b.closest('.modal'); T.clearErrors(m); const d = T.formData(m);
          if (!d.nombre.trim()) return T.fieldError(m.querySelector('[name=nombre]'), 'Escribe el nombre.');
          if (T.db.costCenters.find((x) => T.norm(x.nombre) === T.norm(d.nombre.trim()))) return T.fieldError(m.querySelector('[name=nombre]'), 'Ya existe uno con ese nombre.');
          T.db.costCenters.push({ id: T.uid('cc'), nombre: d.nombre.trim(), tipo: d.tipo, activo: true });
          T.audit('Crear centro de coste', d.nombre.trim(), d.tipo, []);
          T.save(); T.closeModal(); T.refresh();
        } },
      });
    },
    renCc(el) {
      const x = T.db.costCenters.find((c) => c.id === el.dataset.id);
      T.modal({
        title: 'Renombrar', body: T.field({ label: 'Nombre', name: 'nombre', req: true, value: x.nombre }),
        foot: '<button class="btn" data-act="close">Cancelar</button><button class="btn p" data-act="ok">Guardar</button>',
        acts: { ok(b) {
          const m = b.closest('.modal'); const v = m.querySelector('[name=nombre]').value.trim();
          if (!v) return T.fieldError(m.querySelector('[name=nombre]'), 'Escribe el nombre.');
          T.audit('Renombrar centro de coste', x.nombre, '', [{ campo: 'nombre', antes: x.nombre, despues: v }]);
          x.nombre = v; T.save(); T.closeModal(); T.refresh();
        } },
      });
    },
    togCc(el) { const x = T.db.costCenters.find((c) => c.id === el.dataset.id); x.activo = !x.activo; T.audit(x.activo ? 'Activar centro de coste' : 'Desactivar centro de coste', x.nombre, '', []); T.save(); T.refresh(); },
    delCc(el) {
      const x = T.db.costCenters.find((c) => c.id === el.dataset.id);
      T.confirm({ title: 'Eliminar «' + T.esc(x.nombre) + '»', text: 'No tiene clientes asociados, así que se puede eliminar.', ok: 'Eliminar centro', danger: true, onOk: () => {
        T.db.costCenters = T.db.costCenters.filter((c) => c.id !== x.id); T.audit('Eliminar centro de coste', x.nombre, '', []); T.save(); T.refresh();
      } });
    },
  },
};

/* ---------- UI-22 Alertas ---------- */
T.views.alerts = {
  menu: 'alerts',
  render() {
    return `${T.head('Alertas', '<button class="btn p" data-act="edit">Nueva alerta</button>')}
      <section class="card"><h2>Alertas configuradas</h2>
        ${T.table([{ h: 'Regla' }, { h: 'Umbral' }, { h: 'Activa' }, { h: 'Casos ahora' }, { h: '' }], T.db.alerts.map((a) => {
          const r = T.ALERT_RULES[a.regla];
          const hits = a.activa ? T.evalAlert(a) : [];
          return `<tr class="${a.activa ? '' : 'dim'}"><td><b>${a.regla}</b><div class="small">${r.preview(a.umbral)}</div></td><td>${r.unidad === 'EUR' ? T.money(a.umbral) + ' EUR' : a.umbral + ' ' + r.unidad}</td><td><input type="checkbox" role="switch" class="sw" data-change="tog" data-id="${a.id}" ${a.activa ? 'checked' : ''} aria-label="Alerta ${a.regla} activa"></td>
            <td>${a.activa ? (hits.length ? '<details><summary>' + hits.length + ' casos</summary><ul class="small">' + hits.map((h) => '<li><a href="' + h.link + '">' + T.esc(h.txt) + '</a></li>').join('') + '</ul></details>' : '<span class="small">Ningún caso</span>') : '—'}</td>
            <td class="r nowrap"><button class="btn sm l" data-act="edit" data-id="${a.id}">Editar</button> <button class="btn sm l d" data-act="del" data-id="${a.id}">Eliminar</button></td></tr>`;
        }), 'No hay alertas configuradas.')}
        <p class="small">Solo se admiten las reglas del catálogo cerrado. Cada caso nuevo genera un aviso a los Administradores (una sola vez), según sus preferencias de recepción.</p></section>`;
  },
  acts: {
    edit(el) {
      const a = el.dataset.id && T.db.alerts.find((x) => x.id === el.dataset.id);
      const draw = (m) => {
        const d = T.formData(m);
        const r = T.ALERT_RULES[d.regla];
        m.querySelector('[name=umbral]').closest('.f').querySelector('label').textContent = r.unidad === 'EUR' ? 'Importe (EUR)' : 'Número de días';
        const v = T.num(d.umbral);
        m.querySelector('#al-prev').textContent = 'Vista previa: «' + r.preview(Number.isFinite(v) ? v : 'N') + '»';
      };
      T.modal({
        title: a ? 'Editar alerta' : 'Nueva alerta',
        body: T.field({ label: 'Tipo de regla', name: 'regla', type: 'select', value: a ? a.regla : 'DIAS_VENCIDA', options: Object.entries(T.ALERT_RULES).map(([k, r]) => [k, r.label + ' (' + k + ')']), on: 'redraw', hint: 'Solo se admiten las reglas del catálogo cerrado.' }) +
          T.field({ label: 'Número de días', name: 'umbral', req: true, value: a ? (T.ALERT_RULES[a.regla].unidad === 'EUR' ? T.money(a.umbral) : a.umbral) : '', on: 'redraw', attrs: ' inputmode="decimal"' }) + '<div class="alert i"><div id="al-prev" aria-live="polite"></div></div>',
        foot: '<button class="btn" data-act="close">Cancelar</button><button class="btn p" data-act="ok">Guardar alerta</button>',
        onMount: draw,
        acts: {
          redraw: (x) => draw(x.closest('.modal')),
          ok(b) {
            const m = b.closest('.modal');
            T.clearErrors(m);
            const d = T.formData(m);
            const r = T.ALERT_RULES[d.regla];
            const v = T.num(d.umbral);
            const inp = m.querySelector('[name=umbral]');
            if (r.unidad === 'días' && !(Number.isInteger(v) && v > 0 && v <= 3650)) return T.fieldError(inp, 'Debe ser un número entero mayor que cero.');
            if (r.unidad === 'EUR' && !(v > 0 && v <= 1e9)) return T.fieldError(inp, 'Debe ser un importe mayor que cero.');
            if (T.db.alerts.find((x) => x !== a && x.regla === d.regla && x.umbral === v)) return T.fieldError(inp, 'Ya existe una alerta igual.');
            if (a) { T.audit('Modificar alerta', 'Alerta ' + a.regla, '', [{ campo: 'umbral', antes: String(a.umbral), despues: String(v) }]); Object.assign(a, { regla: d.regla, umbral: v }); }
            else { T.db.alerts.push({ id: T.uid('al'), regla: d.regla, umbral: v, activa: true }); T.audit('Crear alerta', 'Alerta ' + d.regla, String(v), []); }
            const n = T.runAlerts();
            T.save(); T.closeModal(); T.refresh(); T.toast('Alerta guardada' + (n ? ': ' + n + ' avisos nuevos.' : '.'));
          },
        },
      });
    },
    tog(el) { const a = T.db.alerts.find((x) => x.id === el.dataset.id); a.activa = el.checked; T.audit(a.activa ? 'Activar alerta' : 'Desactivar alerta', 'Alerta ' + a.regla, '', []); if (a.activa) T.runAlerts(); T.save(); T.refresh(); },
    del(el) {
      const a = T.db.alerts.find((x) => x.id === el.dataset.id);
      T.confirm({ title: 'Eliminar alerta', text: 'Se eliminará la alerta ' + a.regla + '.', ok: 'Eliminar alerta', danger: true, onOk: () => { T.db.alerts = T.db.alerts.filter((x) => x !== a); T.audit('Eliminar alerta', 'Alerta ' + a.regla, '', []); T.save(); T.refresh(); } });
    },
  },
};

/* ---------- UI-23 Plantillas ---------- */
T.views.templates = {
  menu: 'templates',
  render() {
    const st = (T.ui.tpl = T.ui.tpl || { tipo: 'AVISO_IMPAGO', idioma: 'es', tab: 'edicion' });
    const tpl = T.db.templates.find((t) => t.tipo === st.tipo && t.idioma === st.idioma) || T.db.templates.find((t) => t.tipo === st.tipo);
    st.idioma = tpl.idioma;
    const ver = tpl.versiones[tpl.versiones.length - 1];
    const langs = T.db.templates.filter((t) => t.tipo === st.tipo).map((t) => t.idioma);
    const vars = T.db.tvars[st.tipo];
    const uses = [];
    T.db.invoices.forEach((i) => i.comms.forEach((c) => { if (c.tipo === st.tipo) uses.push({ i, c }); }));
    return `${T.head('Plantillas de comunicación')}
      <div class="toolbar">${T.field({ label: 'Tipo', name: 'tipo', type: 'select', value: st.tipo, options: Object.keys(T.db.tvars).map((k) => [k, T.TPL_LABEL[k]]), on: 'sel' }).replace('class="f "', 'class="f" style="margin:0;min-width:220px"')}
        ${T.field({ label: 'Idioma', name: 'idioma', type: 'select', value: st.idioma, options: langs.map((l) => [l, T.LANGS[l]]), on: 'sel' }).replace('class="f "', 'class="f" style="margin:0;min-width:160px"')}
        <button class="btn" data-act="lang">+ Otro idioma</button></div>
      ${T.tabs([['edicion', 'Edición'], ['versiones', 'Versiones', tpl.versiones.length], ['uso', 'Historial de uso', uses.length]], st.tab, 'tab', 'Secciones de la plantilla')}
      ${st.tab === 'edicion' ? `<p class="small">Versión vigente: v${ver.v} · modificada por ${T.esc(T.uname(ver.autor))} el ${T.dmy(ver.fecha)}</p>
      <div class="grid2">
        <section class="card" id="tpl-ed"><h2>Edición</h2>
          ${T.field({ label: 'Asunto', name: 'asunto', value: ver.asunto, req: true, on: 'live' })}
          ${T.field({ label: 'Contenido', name: 'cuerpo', type: 'textarea', rows: 9, value: ver.cuerpo, req: true, on: 'live' })}
          <div class="f"><span class="lbl">Variables disponibles <span class="small">(pulsa para insertar)</span></span><div class="vars">${vars.map((v) => '<button type="button" data-act="ins" data-v="' + v + '">{' + v + '}</button>').join('')}</div></div>
          <div class="btnbar end"><button class="btn" data-act="reset">Descartar cambios</button><button class="btn p" data-act="saveVer">Guardar nueva versión</button></div></section>
        <section class="card"><h2>Previsualización con datos de ejemplo</h2><div id="tpl-err" aria-live="polite"></div><div class="preview-mail" lang="${st.idioma}"><div class="s" id="pv-s"></div><div class="b" id="pv-b"></div></div>
          <p class="small">Datos de ejemplo: factura F2026-000123 de Alfa Renovables S.L. Los envíos reales usan esta misma plantilla.</p></section>
      </div>` : st.tab === 'versiones' ? '<section class="card">' + T.table([{ h: 'Versión' }, { h: 'Autor' }, { h: 'Fecha' }, { h: 'Asunto' }, { h: '' }], tpl.versiones.slice().reverse().map((x, i) => `<tr><td>v${x.v}${i === 0 ? ' <span class="badge ok">vigente</span>' : ''}</td><td>${T.esc(T.uname(x.autor))}</td><td>${T.dmy(x.fecha)}</td><td lang="${tpl.idioma}">${T.esc(x.asunto)}</td><td class="r">${i ? '<button class="btn sm l" data-act="restore" data-v="' + x.v + '">Restaurar como nueva versión</button>' : ''}</td></tr>`)) + '<p class="small">Las versiones anteriores se conservan: cada comunicación enviada indica la versión que usó.</p></section>'
        : '<section class="card">' + T.table([{ h: 'Fecha' }, { h: 'Factura' }, { h: 'Destinatario' }, { h: 'Versión' }, { h: 'Resultado' }], uses.sort((a, b) => b.c.fecha.localeCompare(a.c.fecha)).slice(0, 40).map(({ i, c }) => `<tr><td>${T.dm(c.fecha)}</td><td>${T.invLink(i)}</td><td>${T.esc(c.destinatario)}</td><td>${c.plantilla}</td><td>${T.badge(c.resultado)}</td></tr>`), 'Esta plantilla aún no se ha usado.') + '</section>'}`;
  },
  mount(root) { if (root.querySelector('#pv-s')) T.views.templates.preview(); },
  sample() { return { empresa: 'Alfa Renovables S.L.', contacto: 'Luis Mora', numero_factura: 'F2026-000123', importe: '1.210,00 EUR', vencimiento: '01/12/2026', responsable: 'Ana Ruiz', enlace_pdf: 'https://turbineh.com/f/F2026-000123' }; },
  preview() {
    const st = T.ui.tpl;
    const a = document.querySelector('[name=asunto]').value, b = document.querySelector('[name=cuerpo]').value;
    const allowed = T.db.tvars[st.tipo];
    const bad = [...T.varsIn(a), ...T.varsIn(b)].filter((v) => !allowed.includes(v));
    document.getElementById('tpl-err').innerHTML = bad.length ? '<div class="alert e"><div>' + bad.map((v) => 'La variable {' + T.esc(v) + '} no existe para este tipo de comunicación.').join('<br>') + '</div></div>' : '';
    const s = T.views.templates.sample();
    document.getElementById('pv-s').textContent = T.fill(a, s);
    document.getElementById('pv-b').textContent = T.fill(b, s);
    return bad;
  },
  acts: {
    sel(el) { T.ui.tpl[el.name] = el.value; if (el.name === 'tipo') T.ui.tpl.idioma = 'es'; T.refresh(); },
    tab(el) { T.ui.tpl.tab = el.dataset.k; T.refresh(); },
    live() { T.views.templates.preview(); },
    ins(el) {
      const ta = document.querySelector('[name=cuerpo]');
      const p = ta.selectionStart ?? ta.value.length;
      ta.value = ta.value.slice(0, p) + '{' + el.dataset.v + '}' + ta.value.slice(ta.selectionEnd ?? p);
      ta.focus(); ta.selectionStart = ta.selectionEnd = p + el.dataset.v.length + 2;
      T.views.templates.preview();
    },
    reset() { T.refresh(); },
    saveVer() {
      const st = T.ui.tpl;
      const tpl = T.db.templates.find((t) => t.tipo === st.tipo && t.idioma === st.idioma);
      const a = document.querySelector('[name=asunto]'), b = document.querySelector('[name=cuerpo]');
      T.clearErrors(document.getElementById('tpl-ed'));
      if (!a.value.trim()) return T.fieldError(a, 'El asunto no puede estar vacío.');
      if (!b.value.trim()) return T.fieldError(b, 'El contenido no puede estar vacío.');
      if (T.views.templates.preview().length) return T.toast('Corrige las variables que no existen antes de guardar.', 'err');
      const last = tpl.versiones[tpl.versiones.length - 1];
      if (last.asunto === a.value && last.cuerpo === b.value) return T.toast('No hay cambios que guardar.', 'err');
      tpl.versiones.push({ v: last.v + 1, asunto: a.value, cuerpo: b.value, autor: T.me().id, fecha: T.TODAY });
      T.audit('Guardar versión de plantilla', 'Plantilla ' + tpl.tipo + ' (' + tpl.idioma + ')', 'v' + (last.v + 1), [{ campo: 'version', antes: 'v' + last.v, despues: 'v' + (last.v + 1) }]);
      T.save(); T.refresh(); T.toast('Versión v' + (last.v + 1) + ' guardada.');
    },
    restore(el) {
      const st = T.ui.tpl;
      const tpl = T.db.templates.find((t) => t.tipo === st.tipo && t.idioma === st.idioma);
      const old = tpl.versiones.find((x) => x.v === Number(el.dataset.v));
      const n = tpl.versiones[tpl.versiones.length - 1].v + 1;
      tpl.versiones.push({ ...old, v: n, autor: T.me().id, fecha: T.TODAY });
      T.audit('Restaurar versión de plantilla', 'Plantilla ' + tpl.tipo, 'v' + old.v + ' → v' + n, []);
      T.save(); T.refresh(); T.toast('Restaurada como v' + n + '.');
    },
    lang() {
      const st = T.ui.tpl;
      const have = T.db.templates.filter((t) => t.tipo === st.tipo).map((t) => t.idioma);
      const opts = Object.entries(T.LANGS).filter(([k]) => !have.includes(k));
      if (!opts.length) return T.toast('Ya existen plantillas en todos los idiomas.', 'err');
      T.modal({
        title: 'Plantilla en otro idioma', body: T.field({ label: 'Idioma', name: 'l', type: 'select', options: opts }) + '<p class="small">Se crea una plantilla nueva (v1) a partir de la versión vigente en español, para que la traduzcas. Los contactos con ese idioma la recibirán.</p>',
        foot: '<button class="btn" data-act="close">Cancelar</button><button class="btn p" data-act="ok">Crear plantilla</button>',
        acts: { ok(b) {
          const l = b.closest('.modal').querySelector('[name=l]').value;
          const src = T.db.templates.find((t) => t.tipo === st.tipo && t.idioma === 'es');
          const v = src.versiones[src.versiones.length - 1];
          T.db.templates.push({ id: T.uid('tp'), tipo: st.tipo, idioma: l, versiones: [{ v: 1, asunto: v.asunto, cuerpo: v.cuerpo, autor: T.me().id, fecha: T.TODAY }] });
          st.idioma = l; T.audit('Crear plantilla', 'Plantilla ' + st.tipo + ' (' + l + ')', '', []);
          T.save(); T.closeModal(); T.refresh();
        } },
      });
    },
  },
};

/* ---------- UI-24 Usuarios ---------- */
T.views.users = {
  menu: 'users',
  render() {
    const me = T.me();
    const st = (T.ui.usr = T.ui.usr || { who: 'u-ana', sel: new Set() });
    const count = (id) => T.db.clients.filter((c) => c.responsable === id).length;
    const theirs = T.db.clients.filter((c) => c.responsable === st.who);
    const all = theirs.length && theirs.every((c) => st.sel.has(c.id));
    return `${T.head('Usuarios y asignación de clientes', '<button class="btn p" data-act="invite">Invitar usuario</button>')}
      <section class="card">${T.table([{ h: 'Nombre' }, { h: 'Correo corporativo' }, { h: 'Rol' }, { h: 'Estado' }, { h: 'Clientes', r: 1 }, { h: '' }], T.db.users.map((u) => {
        const canTouch = u.id !== me.id && T.rank(u.role) < T.rank(me.role);
        return `<tr><td><span class="row nowrap-row"><span class="av sm" aria-hidden="true">${T.initials(u.name)}</span>${T.esc(u.name)}${u.id === me.id ? ' <span class="small">(tú)</span>' : ''}</span></td><td>${T.esc(u.email)}</td><td>${T.ROLES[u.role]}</td><td>${T.badge(u.estado)}</td><td class="r">${count(u.id)}</td>
          <td class="r nowrap">${canTouch ? (u.estado === 'INVITADO' ? '<button class="btn sm l" data-act="resendInv" data-id="' + u.id + '">Reenviar invitación</button>' : '<button class="btn sm l" data-act="role" data-id="' + u.id + '">Cambiar rol</button> <button class="btn sm l ' + (u.estado === 'ACTIVO' ? 'd' : '') + '" data-act="toggle" data-id="' + u.id + '">' + (u.estado === 'ACTIVO' ? 'Desactivar' : 'Reactivar') + '</button>') : ''}</td></tr>`;
      }))}</section>
      <section class="card"><div class="card-h"><h2>Clientes de</h2>${T.field({ label: '<span class="sr">Usuario</span>', name: 'who', type: 'select', value: st.who, options: T.db.users.filter((u) => u.estado !== 'DESACTIVADO' || count(u.id)).map((u) => [u.id, u.name]), on: 'who' }).replace('class="f "', 'class="f" style="margin:0;min-width:200px"')}</div>
        <div class="toolbar"><label class="check"><input type="checkbox" data-change="all" ${all ? 'checked' : ''} ${!all && st.sel.size ? 'data-indet="1"' : ''}> Seleccionar todos</label><span class="small">${st.sel.size} seleccionados</span></div>
        ${T.table([{ h: '<span class="sr">Seleccionar</span>' }, { h: 'Cliente' }, { h: 'Tareas pendientes', r: 1 }], theirs.map((c) => `<tr><td style="width:30px"><input type="checkbox" data-change="pick" data-id="${c.id}" ${st.sel.has(c.id) ? 'checked' : ''} aria-label="Seleccionar ${T.esc(c.comercial)}"></td><td>${T.clientLink(c.id)}</td><td class="r">${T.db.tasks.filter((t) => t.clientId === c.id && !t.hecha).length}</td></tr>`), 'No tiene clientes asignados.')}
        <div class="toolbar mt">${T.field({ label: 'Reasignar seleccionados a', name: 'to', type: 'select', options: T.activeUsers().filter((u) => u.id !== st.who).map((u) => [u.id, u.name]) }).replace('class="f "', 'class="f" style="margin:0;min-width:220px"')}
          <button class="btn p" data-act="reassign" ${st.sel.size ? '' : 'disabled'}>Reasignar ${st.sel.size || ''}</button></div>
        <p class="small">Las tareas pendientes de esos clientes pasan al nuevo responsable.</p></section>`;
  },
  mount(root) { root.querySelectorAll('[data-indet]').forEach((c) => { c.indeterminate = true; }); },
  inviteLink(u) {
    const token = T.createInvite(u);
    T.save();
    T.modal({ title: 'Invitación enviada', body: '<p>Se ha enviado un correo a <b>' + T.esc(u.email) + '</b> con un enlace válido durante 7 días.</p><p class="small">En esta demostración no se envían correos. Puedes abrir el enlace aquí para activar la cuenta (se cerrará tu sesión):</p><p><a class="btn sm" href="#/activar/' + token + '" data-act="openInvite">Abrir enlace de activación</a></p>', acts: { openInvite: () => { T.closeModal(); T.db.session = null; T.save(); T.ui = {}; location.hash = '#/activar/' + token; } } });
  },
  acts: {
    who(el) { T.ui.usr = { who: el.value, sel: new Set() }; T.refresh(); },
    pick(el) { const s = T.ui.usr.sel; el.checked ? s.add(el.dataset.id) : s.delete(el.dataset.id); T.refresh(); },
    all(el) { T.ui.usr.sel = new Set(el.checked ? T.db.clients.filter((c) => c.responsable === T.ui.usr.who).map((c) => c.id) : []); T.refresh(); },
    reassign(el) {
      const to = el.closest('.card').querySelector('[name=to]').value;
      const ids = [...T.ui.usr.sel];
      ids.forEach((id) => {
        const c = T.client(id);
        T.audit('Reasignar cliente', 'Cliente ' + c.comercial, '', [{ campo: 'responsable', antes: T.uname(c.responsable), despues: T.uname(to) }]);
        T.timeline(id, 'Responsable cambiado: ' + T.uname(c.responsable) + ' → ' + T.uname(to));
        c.responsable = to;
        T.db.tasks.forEach((t) => { if (t.clientId === id && !t.hecha) t.responsable = to; });
      });
      T.notify([to], T.me().name + ' te ha asignado ' + ids.length + ' cliente' + (ids.length > 1 ? 's' : ''), '#/clientes', 'ASIGNACION');
      T.ui.usr.sel = new Set();
      T.save(); T.refresh(); T.toast(ids.length + ' clientes reasignados a ' + T.uname(to) + '.');
    },
    invite() {
      const me = T.me();
      const roles = Object.entries(T.ROLES).filter(([k]) => T.rank(k) < T.rank(me.role));
      T.modal({
        title: 'Invitar usuario',
        body: T.field({ label: 'Nombre y apellidos', name: 'name', req: true }) + T.field({ label: 'Correo corporativo', name: 'email', type: 'email', req: true, ph: 'nombre@turbineh.com', attrs: ' autocapitalize="off"' }) +
          T.field({ label: 'Rol', name: 'role', type: 'select', options: roles, hint: 'Solo se ofrecen los roles que puedes conceder.' }),
        foot: '<button class="btn" data-act="close">Cancelar</button><button class="btn p" data-act="ok">Enviar invitación</button>',
        acts: { ok(b) {
          const m = b.closest('.modal');
          T.clearErrors(m);
          const d = T.formData(m);
          const email = d.email.trim().toLowerCase();
          if (!d.name.trim()) return T.fieldError(m.querySelector('[name=name]'), 'Escribe el nombre.');
          if (!T.isEmail(email)) return T.fieldError(m.querySelector('[name=email]'), 'Formato de correo no válido.');
          if (!email.endsWith('@turbineh.com')) return T.fieldError(m.querySelector('[name=email]'), 'El correo debe pertenecer al dominio corporativo autorizado (turbineh.com).');
          if (T.db.users.find((u) => u.email === email)) return T.fieldError(m.querySelector('[name=email]'), 'Ya existe un usuario con ese correo.');
          const u = { id: T.uid('u'), name: d.name.trim(), email, role: d.role, estado: 'INVITADO', password: '', twofa: false };
          T.db.users.push(u);
          T.db.prefs[u.id] = JSON.parse(JSON.stringify(T.db.prefs['u-ana']));
          T.audit('Invitar usuario', 'Usuario ' + email, T.ROLES[d.role], [{ campo: 'estado', antes: '', despues: 'INVITADO' }]);
          T.closeModal(); T.refresh();
          T.views.users.inviteLink(u);
        } },
      });
    },
    resendInv(el) { const u = T.user(el.dataset.id); T.audit('Reenviar invitación', 'Usuario ' + u.email, '', []); T.views.users.inviteLink(u); },
    role(el) {
      const me = T.me();
      const u = T.user(el.dataset.id);
      T.modal({
        title: 'Cambiar rol de ' + T.esc(u.name),
        body: T.field({ label: 'Rol', name: 'role', type: 'select', value: u.role, options: Object.entries(T.ROLES).filter(([k]) => T.rank(k) < T.rank(me.role)), hint: 'Solo se ofrecen los roles que puedes conceder.' }),
        foot: '<button class="btn" data-act="close">Cancelar</button><button class="btn p" data-act="ok">Guardar rol</button>',
        acts: { ok(b) {
          const r = b.closest('.modal').querySelector('[name=role]').value;
          if (r !== u.role) { T.audit('Cambiar rol', 'Usuario ' + u.email, '', [{ campo: 'rol', antes: T.ROLES[u.role], despues: T.ROLES[r] }]); u.role = r; T.notify([u.id], 'Tu rol ha cambiado a ' + T.ROLES[r], '#/trabajo', 'USUARIO'); }
          T.save(); T.closeModal(); T.refresh();
        } },
      });
    },
    toggle(el) {
      const u = T.user(el.dataset.id);
      const n = T.db.clients.filter((c) => c.responsable === u.id).length;
      if (u.estado === 'ACTIVO') {
        T.confirm({ title: 'Desactivar a ' + T.esc(u.name), text: 'No podrá iniciar sesión. ' + (n ? 'Tiene ' + n + ' clientes asignados: reasígnalos para que no queden sin responsable.' : 'No tiene clientes asignados.'), ok: 'Desactivar usuario', danger: true, onOk: () => {
          u.estado = 'DESACTIVADO'; T.audit('Desactivar usuario', 'Usuario ' + u.email, '', [{ campo: 'estado', antes: 'ACTIVO', despues: 'DESACTIVADO' }]);
          if (n) T.ui.usr = { who: u.id, sel: new Set() };
          T.save(); T.refresh();
        } });
      } else { u.estado = 'ACTIVO'; T.audit('Reactivar usuario', 'Usuario ' + u.email, '', [{ campo: 'estado', antes: 'DESACTIVADO', despues: 'ACTIVO' }]); T.save(); T.refresh(); }
    },
  },
};

/* ---------- UI-26 Monitorización ---------- */
T.views.monitor = {
  menu: 'monitor',
  render() {
    const mo = T.db.monitor;
    const gen = mo.generacion.n ?? T.db.invoices.filter((i) => i.emision === mo.generacion.ts.slice(0, 10) && i.tipo === 'RECURRENTE').length;
    const cola = mo.cola;
    const sent = T.db.invoices.flatMap((i) => i.comms).filter((c) => c.fecha.startsWith(T.TODAY.slice(0, 7)));
    const fail = sent.filter((c) => c.resultado !== 'ENTREGADA').length;
    return `${T.head('Monitorización', '<button class="btn" data-act="refresh">Actualizar</button>', '', '<span class="small">Última actualización: ' + T.dmyHm(T.ui.monTs || T.now()) + '</span>')}
      <div class="kpis">
        ${T.kpi('Última generación recurrente', T.dmHm(mo.generacion.ts), T.badge(mo.generacion.estado) + ' ' + gen + ' facturas, ' + mo.generacion.errores + ' omitidas')}
        ${T.kpi('Cola de correos pendientes', cola.length, cola.filter((c) => c.estado === 'EN_COLA').length + ' en cola, ' + cola.filter((c) => c.estado === 'REINTENTO').length + ' reintento')}
        ${T.kpi('Errores de integración (24 h)', mo.errores.length, mo.errores.length ? T.esc(mo.errores[0].desc) : 'Sin errores', mo.errores.length ? 'e' : '')}
        ${T.kpi('Última copia de seguridad', T.dmHm(mo.backup.ts), T.badge(mo.backup.estado))}
      </div>
      <div class="grid2">
        <section class="card"><h2>Errores recientes</h2>${T.table([{ h: 'Fecha' }, { h: 'Origen' }, { h: 'Identificador' }, { h: 'Descripción' }, { h: '' }], mo.errores.map((e, i) => `<tr><td class="nowrap">${T.dmHm(e.ts)}</td><td>${e.origen}</td><td>${e.ident}</td><td>${T.esc(e.desc)}</td><td class="r"><button class="btn sm l" data-act="det" data-i="${i}">Ver detalle</button></td></tr>`), 'Sin errores recientes.')}</section>
        <section class="card"><h2>Cola de envíos</h2>${T.table([{ h: 'Tipo' }, { h: 'Destinatario' }, { h: 'Estado' }], cola.map((q) => `<tr><td>${T.TPL_LABEL[q.tipo] || q.tipo}</td><td>${T.esc(q.destinatario)}</td><td>${T.badge(q.estado)}</td></tr>`), 'La cola está vacía.')}
          ${cola.length ? '<button class="btn sm mt" data-act="flush">Procesar cola ahora</button>' : ''}</section>
      </div>
      <section class="card"><h2>Métricas agregadas</h2><dl class="dl"><dt>Tiempo medio de generación mensual</dt><dd>${mo.metricas.tiempoGeneracion}</dd><dt>Comunicaciones este mes</dt><dd>${sent.length} enviadas, ${fail} fallidas (${sent.length ? Math.round((fail / sent.length) * 1000) / 10 : 0} %)</dd><dt>Movimientos sin conciliar</dt><dd>${T.db.movements.filter((m) => OPEN_MOV.includes(m.estado)).length}</dd></dl>
        <p class="small">Datos agregados, sin identificar ni clasificar a empleados (BR-08).</p></section>`;
  },
  acts: {
    refresh() { T.ui.monTs = T.now(); T.refresh(); T.toast('Estado actualizado.'); },
    det(el) { const e = T.db.monitor.errores[el.dataset.i]; T.modal({ title: e.ident, body: '<dl class="dl"><dt>Fecha</dt><dd>' + T.dmyHm(e.ts) + '</dd><dt>Origen</dt><dd>' + e.origen + '</dd><dt>Descripción</dt><dd>' + T.esc(e.desc) + '</dd><dt>Detalle</dt><dd>' + T.esc(e.detalle) + '</dd></dl>', foot: '<button class="btn" data-act="close">Cerrar</button><button class="btn p" data-act="retry">Reintentar ahora</button>', acts: { retry() { T.db.monitor.errores = T.db.monitor.errores.filter((x) => x !== e); T.audit('Reintentar integración', e.ident, e.origen, []); T.save(); T.closeModal(); T.refresh(); T.toast('Reintento correcto: ' + e.origen + ' responde.'); } } }); },
    flush() { const n = T.db.monitor.cola.length; T.db.monitor.cola = []; T.audit('Procesar cola de correos', 'Cola', n + ' envíos', []); T.save(); T.refresh(); T.toast(n + ' envíos procesados.'); },
  },
};

T.route('#/informes', 'reports');
T.route('#/solicitudes/:id', 'request');
T.route('#/aprobaciones', 'approvals', 'ADMIN');
T.route('#/aprobaciones/:id', 'approvals', 'ADMIN');
T.route('#/dashboard', 'dashboard', 'ADMIN');
T.route('#/objetivos', 'objectives', 'ADMIN');
T.route('#/alertas', 'alerts', 'ADMIN');
T.route('#/plantillas', 'templates', 'ADMIN');
T.route('#/usuarios', 'users', 'ADMIN');
T.route('#/monitorizacion', 'monitor', 'ADMIN');
