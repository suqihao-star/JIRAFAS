/* Estado persistente (localStorage) y reglas de negocio. */
'use strict';

T.KEY = 'turbineh-demo-v2';
T.VERSION = 2;

/* ---------- Persistencia ---------- */
T.storageOk = true;
T.load = () => {
  try {
    localStorage.setItem('turbineh-probe', '1');
    localStorage.removeItem('turbineh-probe');
  } catch (e) { T.storageOk = false; }
  try {
    const s = T.storageOk && localStorage.getItem(T.KEY);
    T.db = s ? JSON.parse(s) : T.seed();
    if (!T.db || T.db.version !== T.VERSION) T.db = T.seed();
  } catch (e) {
    T.db = T.seed();
  }
  T.primeAlerts();
};
// Marca como ya avisados los casos de alerta existentes al cargar los datos iniciales, para no inundar de avisos.
T.primeAlerts = () => {
  if (T.db.alertsPrimed) return;
  T.db.alertSent = T.db.alertSent || {};
  T.db.alerts.filter((a) => a.activa).forEach((al) => T.evalAlert(al).forEach((h) => { T.db.alertSent[al.id + ':' + al.umbral + ':' + h.key] = T.TODAY; }));
  T.db.alertsPrimed = true;
};
// Guarda todo el estado. Devuelve false si el navegador no permite guardar (cuota llena, modo privado, file:// restringido).
T.save = () => {
  if (!T.storageOk) { T.saveFailed(); return false; }
  try {
    const raw = localStorage.getItem(T.KEY);
    const stored = raw ? JSON.parse(raw) : null;
    if (stored && (stored.rev || 0) > (T.db.rev || 0)) {
      // Otra pestaña ha guardado cambios más recientes: no se sobrescriben.
      T.db = stored;
      T.toast('Los datos han cambiado en otra pestaña. Se ha cargado la versión más reciente; repite la acción si hace falta.', 'err');
      setTimeout(() => T.render(), 0);
      return false;
    }
    T.db.rev = (T.db.rev || 0) + 1;
    localStorage.setItem(T.KEY, JSON.stringify(T.db));
    T._saveError = false;
    const b = document.getElementById('save-error');
    if (b) b.remove();
    return true;
  } catch (e) {
    console.warn('No se pudo guardar', e);
    T.saveFailed();
    return false;
  }
};
T.saveFailed = () => {
  T._saveError = Date.now();
  if (document.getElementById('save-error')) return;
  const d = document.createElement('div');
  d.id = 'save-error';
  d.setAttribute('role', 'alert');
  d.innerHTML = '<div><b>No se han podido guardar los cambios.</b> El navegador no permite guardar más datos en este equipo, así que se perderán al recargar. Descarga una copia o abre la aplicación desde un servidor local.</div>' +
    '<button class="btn sm" data-act="backup">Descargar copia</button><button class="iconbtn" data-act="dismissSave" aria-label="Cerrar aviso">×</button>';
  document.body.appendChild(d);
};
T.acts = T.acts || {};
T.acts.backup = () => T.download('turbineh_copia_' + T.TODAY + '.json', JSON.stringify(T.db, null, 1), 'application/json');
T.acts.dismissSave = () => { const b = document.getElementById('save-error'); if (b) b.remove(); };

// Sincronización entre pestañas: si otra pestaña guarda o cierra la sesión, esta se actualiza.
window.addEventListener('storage', (e) => {
  if (e.key !== T.KEY || !e.newValue) return;
  try {
    const prevSession = T.db && T.db.session;
    T.db = JSON.parse(e.newValue);
    if (T.db.session !== prevSession) { T.ui = {}; T.render(); if (!T.db.session) T.toast('La sesión se ha cerrado en otra pestaña.'); }
    else if (T.refresh) T.refresh();
  } catch (err) { /* valor no válido: se ignora */ }
});

// Restablece los datos de demostración. El registro de auditoría se conserva (NFR-09).
T.reset = () => {
  const session = T.db && T.db.session;
  const audit = (T.db && T.db.audit) || [];
  const rev = (T.db && T.db.rev) || 0;
  T.db = T.seed();
  T.db.session = session;
  T.db.rev = rev;
  const seedIds = new Set(T.db.audit.map((a) => a.id));
  T.db.audit = [...audit.filter((a) => !seedIds.has(a.id)), ...T.db.audit].sort((a, b) => b.ts.localeCompare(a.ts));
  T.audit('Restablecer datos de demostración', 'Demostración', 'El registro de auditoría se conserva', []);
  T.save();
};

/* ---------- Usuarios y permisos ---------- */
T.ROLES = { OPERATIVO: 'Usuario operativo', ADMIN: 'Administrador', SUPERADMIN: 'Superadministrador' };
T.rank = (r) => ({ OPERATIVO: 1, ADMIN: 2, SUPERADMIN: 3 }[r] || 0);
T.me = () => (T.db && T.db.users.find((u) => u.id === T.db.session && u.estado === 'ACTIVO')) || null;
T.user = (id) => T.db.users.find((u) => u.id === id);
T.uname = (id) => (id ? (T.user(id) || {}).name || id : 'Sistema');
T.isAdmin = (u = T.me()) => !!u && T.rank(u.role) >= 2;
T.isSuper = (u = T.me()) => !!u && T.rank(u.role) >= 3;
T.activeUsers = () => T.db.users.filter((u) => u.estado === 'ACTIVO');

/* ---------- Clientes ---------- */
T.client = (id) => T.db.clients.find((c) => c.id === id);
T.cname = (id) => (T.client(id) || {}).comercial || '—';
T.visibleClients = (u = T.me()) => T.db.clients.filter((c) => T.isAdmin(u) || c.responsable === u.id);
T.canSeeClient = (c, u = T.me()) => !!c && !!u && (T.isAdmin(u) || c.responsable === u.id);
T.billingContact = (c) => c.contacts.find((x) => x.activo && x.tipos.includes('FACTURACION')) || c.contacts.find((x) => x.activo);
T.isFav = (cid) => (T.db.favs[T.db.session] || []).includes(cid);
T.toggleFav = (cid) => {
  const l = (T.db.favs[T.db.session] = T.db.favs[T.db.session] || []);
  const i = l.indexOf(cid);
  if (i >= 0) l.splice(i, 1); else l.push(cid);
  T.save();
};
T.timeline = (cid, texto, fecha = T.TODAY) => {
  const c = T.client(cid);
  if (c) c.timeline.unshift({ fecha, texto });
};
T.fiscalOk = (c) => !!(c.nif && T.isNif(c.nif) && c.domicilio && c.razon && c.pais);

/* ---------- Suscripciones: precio vigente y cambios programados ---------- */
T.subPrice = (s, date = T.TODAY) => {
  const ch = (s.cambios || []).filter((x) => x.desde <= date).sort((a, b) => a.desde.localeCompare(b.desde)).pop();
  return ch ? ch.nuevo : s.precioBase ?? s.precio;
};
T.subScheduled = (s) => (s.cambios || []).filter((x) => x.desde > T.TODAY).sort((a, b) => a.desde.localeCompare(b.desde));
T.subState = (s) => {
  const parts = [];
  if (s.pausa) parts.push('Pausa ' + (s.pausa.desde > T.TODAY ? 'programada desde ' + T.dmy(s.pausa.desde) : 'desde ' + T.dmy(s.pausa.desde)) + (s.pausa.hasta ? ' hasta ' + T.dmy(s.pausa.hasta) : ''));
  if (s.baja) parts.push('Baja ' + (s.baja.desde > T.TODAY ? 'programada para el ' + T.dmy(s.baja.desde) : 'desde ' + T.dmy(s.baja.desde)));
  T.subScheduled(s).forEach((x) => parts.push('Tarifa ' + T.money(x.nuevo) + ' EUR/mes desde ' + T.dmy(x.desde)));
  return parts.join(' · ');
};

/* ---------- Facturas ---------- */
T.inv = (id) => T.db.invoices.find((i) => i.id === id);
T.invByNum = (n) => T.db.invoices.find((i) => i.numero === n);
T.canSeeInv = (inv, u = T.me()) => !!inv && T.canSeeClient(T.client(inv.clientId), u);
T.invDays = (inv) => {
  const d = inv.dias;
  if (d === 0 || (Number.isInteger(d) && d > 0)) return d;
  const c = T.client(inv.clientId);
  return c ? c.condiciones : T.db.config.vencimientoGeneral;
};
T.invCurrency = (inv) => (inv.snap && inv.snap.moneda) || (T.client(inv.clientId) || {}).moneda || 'EUR';
T.lineBase = (l) => T.r2((Number(l.cantidad) || 0) * (Number(l.precio) || 0) * (1 - (Number(l.descuento) || 0) / 100));
T.totals = (inv) => {
  let base = 0, tax = 0;
  const byTax = {};
  inv.lines.forEach((l) => {
    const b = T.lineBase(l);
    const t = l.fixedTax !== undefined ? l.fixedTax : T.r2((b * (Number(l.iva) || 0)) / 100);
    base += b; tax += t;
    byTax[l.iva] = T.r2((byTax[l.iva] || 0) + t);
  });
  base = T.r2(base); tax = T.r2(tax);
  return { base, tax, total: T.r2(base + tax), byTax };
};
T.CLOSED = ['ANULADA', 'INCOBRABLE', 'DEUDA_CANCELADA'];
T.isEmitted = (inv) => !!inv.numero;
// Ajuste de rectificativas por factura original (con caché por ciclo de pintado).
T.rectMap = () => {
  if (T._rmap) return T._rmap;
  const m = {};
  T.db.invoices.forEach((r) => { if (r.rectifica) m[r.rectifica] = T.r2((m[r.rectifica] || 0) + T.totals(r).total); });
  T._rmap = m;
  Promise.resolve().then(() => { T._rmap = null; });
  return m;
};
T.rectAdj = (inv) => T.rectMap()[inv.id] || 0;
T.netTotal = (inv) => T.r2(T.totals(inv).total + T.rectAdj(inv));
T.pending = (inv) => {
  if (!T.isEmitted(inv) || inv.tipo === 'RECTIFICATIVA' || T.CLOSED.includes(inv.estado)) return 0;
  return Math.max(0, T.r2(T.netTotal(inv) - (inv.pagado || 0)));
};
// Saldo a favor del cliente cuando se ha cobrado más que el importe neto (por ejemplo, tras una rectificación).
T.credit = (inv) => (T.isEmitted(inv) && inv.tipo !== 'RECTIFICATIVA' ? Math.max(0, T.r2((inv.pagado || 0) - T.netTotal(inv))) : 0);
T.isOverdue = (inv) => T.isEmitted(inv) && inv.tipo !== 'RECTIFICATIVA' && T.pending(inv) > 0.005 && inv.vencimiento < T.TODAY;
T.invState = (inv) => {
  if (!T.isEmitted(inv)) return inv.estado;
  if (inv.tipo === 'RECTIFICATIVA') return 'RECTIFICATIVA';
  if (T.CLOSED.includes(inv.estado)) return inv.estado;
  if (T.pending(inv) <= 0.005) return 'PAGADA';
  if ((inv.pagado || 0) > 0) return 'PARCIALMENTE_CONCILIADA';
  if (inv.vencimiento < T.TODAY) return 'VENCIDA';
  return 'ENVIADA';
};
T.visibleInvoices = (u = T.me()) => {
  const ids = new Set(T.visibleClients(u).map((c) => c.id));
  return T.db.invoices.filter((i) => ids.has(i.clientId));
};
T.invLabel = (inv) => inv.numero || '(sin número)';
T.cobros = (inv) => {
  const out = [];
  T.db.movements.forEach((m) => m.asignaciones.forEach((a) => { if (a.invId === inv.id) out.push({ mov: m, importe: a.importe }); }));
  return out;
};
// Datos fiscales del destinatario fijados al emitir: el PDF no cambia aunque luego se edite la ficha.
T.snapshot = (c) => ({ comercial: c.comercial, razon: c.razon, nif: c.nif, domicilio: c.domicilio, pais: c.pais, moneda: c.moneda });

/* ---------- Series y numeración ---------- */
T.serieFor = (tipo, date = T.TODAY) => {
  const want = tipo === 'RECTIFICATIVA' ? 'RECTIFICATIVA' : 'ORDINARIA';
  const list = T.db.config.series.filter((s) => s.tipo === want);
  return (list.find((s) => s.codigo.endsWith(date.slice(0, 4))) || list[0] || {}).codigo || null;
};
T.nextNumber = (codigo) => {
  const s = T.db.config.series.find((x) => x.codigo === codigo);
  if (!s) throw new Error('No existe la serie ' + (codigo || '') + '. Configúrala en Configuración del sistema.');
  let n;
  do { s.ultimo += 1; n = s.prefijo + T.pad(s.ultimo); } while (T.invByNum(n));
  return n;
};

/* ---------- Comunicaciones ---------- */
T.TPL_LABEL = { FACTURA: 'Factura', RECORDATORIO_PREVIO: 'Recordatorio previo', AVISO_IMPAGO: 'Aviso de impago', BIENVENIDA: 'Bienvenida' };
T.tplVersion = (tipo, idioma = 'es') => {
  const t = T.db.templates.find((x) => x.tipo === tipo && x.idioma === idioma) || T.db.templates.find((x) => x.tipo === tipo && x.idioma === 'es');
  if (!t) return null;
  return { tpl: t, ver: t.versiones[t.versiones.length - 1] };
};
T.tplVars = (inv, ct) => {
  const c = T.client(inv.clientId);
  return {
    empresa: (inv.snap && inv.snap.razon) || c.razon, contacto: ct ? ct.nombre : '', numero_factura: inv.numero || '', importe: T.money(T.netTotal(inv)) + ' ' + T.invCurrency(inv),
    vencimiento: T.dmy(inv.vencimiento), responsable: T.uname(c.responsable), enlace_pdf: 'https://turbineh.com/f/' + (inv.numero || ''),
  };
};
// Envía (simula) una comunicación usando la plantilla vigente. Si rebota, abre una incidencia de entrega.
T.sendComm = (inv, tipo, opts = {}) => {
  const c = T.client(inv.clientId);
  const ct = opts.contact || T.billingContact(c);
  const tv = T.tplVersion(tipo, ct ? ct.idioma : 'es');
  const vars = T.tplVars(inv, ct);
  const comm = {
    id: T.uid('cm'), fecha: opts.fecha || T.TODAY, tipo, canal: 'EMAIL', destinatario: ct ? ct.correo : '(sin contacto)',
    plantilla: tv ? 'v' + tv.ver.v + ' (' + tv.tpl.idioma + ')' : '—',
    asunto: tv ? T.fill(tv.ver.asunto, vars) : '', cuerpo: tv ? T.fill(tv.ver.cuerpo, vars) : '',
    resultado: !ct ? 'SIN_DESTINATARIO' : ct.rebota || !T.isEmail(ct.correo) ? 'REBOTADA' : 'ENTREGADA',
  };
  inv.comms.push(comm);
  if (comm.resultado !== 'ENTREGADA') {
    const incId = T.createIncident({
      tipo: 'ENTREGA', clientId: c.id, invoiceId: inv.id, commId: comm.id, prioridad: 'ALTA', responsable: c.responsable,
      titulo: T.TPL_LABEL[tipo] + ' rebotado',
      detalle: 'Factura ' + T.invLabel(inv) + ' · destinatario ' + comm.destinatario + ' · motivo del proveedor: ' + (ct ? 'buzón inexistente' : 'sin contacto de facturación'),
    }, true);
    comm.incidente = incId;
    inv.history.push({ fecha: comm.fecha, texto: T.TPL_LABEL[tipo] + ' rebotado, incidencia ' + incId });
    T.timeline(c.id, T.TPL_LABEL[tipo] + ' de ' + T.invLabel(inv) + ' rebotado', comm.fecha);
  }
  return comm;
};
// Reenvía una comunicación concreta y resuelve solo la incidencia vinculada a ella.
T.resendComm = (inv, comm, contact) => {
  const n = T.sendComm(inv, comm.tipo, { contact });
  if (n.resultado === 'ENTREGADA') {
    comm.resuelta = true;
    inv.history.push({ fecha: T.TODAY, texto: T.TPL_LABEL[comm.tipo] + ' reenviado a ' + n.destinatario });
    T.db.incidents.filter((i) => i.commId === comm.id && ['ABIERTA', 'EN_CURSO'].includes(i.estado)).forEach((i) => {
      i.estado = 'RESUELTA';
      i.comentarios.push({ autor: T.me().id, fecha: T.now(), texto: 'Resuelta: comunicación reenviada a ' + n.destinatario + '.' });
      T.db.notifications.forEach((x) => { if (x.link === '#/incidencias/' + i.id) { x.leida = true; x.resuelta = true; } });
    });
  }
  return n;
};

/* ---------- Emisión ---------- */
T.lineErrors = (l) => {
  const e = [];
  if (!String(l.concepto || '').trim()) e.push('concepto');
  if (!(Number.isFinite(l.cantidad) && l.cantidad > 0 && l.cantidad <= 1e6)) e.push('cantidad');
  if (!(Number.isFinite(l.precio) && l.precio >= 0 && l.precio <= 1e7)) e.push('precio');
  if (!(Number.isFinite(l.descuento) && l.descuento >= 0 && l.descuento <= 100)) e.push('descuento');
  return e;
};
T.emitChecks = (inv) => {
  const c = T.client(inv.clientId);
  const t = T.totals(inv);
  const faltan = [];
  if (!c.nif) faltan.push('NIF'); else if (!T.isNif(c.nif)) faltan.push('NIF válido');
  if (!c.domicilio) faltan.push('domicilio fiscal');
  if (!c.razon) faltan.push('razón social');
  const badLine = inv.lines.findIndex((l) => T.lineErrors(l).length);
  const dias = inv.dias;
  const diasOk = dias === undefined || dias === null || (Number.isInteger(dias) && dias >= 0 && dias <= 180);
  return [
    { key: 'lineas', ok: inv.lines.length > 0 && badLine < 0 && t.total > 0 && Number.isFinite(t.total) && diasOk, txt: 'Líneas, importes y vencimiento',
      err: badLine >= 0 ? 'La línea ' + (badLine + 1) + ' tiene datos no válidos (' + T.lineErrors(inv.lines[badLine]).join(', ') + ').' : !diasOk ? 'El vencimiento debe ser un número entero de 0 a 180 días.' : 'El total debe ser mayor que cero.', fix: '#/facturas/' + inv.id + '/borrador' },
    { key: 'impuestos', ok: inv.lines.every((l) => T.db.config.impuestos.includes(Number(l.iva)) || Number(l.iva) === 0), txt: 'Impuestos configurados', err: 'Hay líneas con un impuesto que no está configurado.', fix: '#/facturas/' + inv.id + '/borrador' },
    { key: 'fiscal', ok: faltan.length === 0, txt: 'Datos fiscales del cliente', err: 'Falta ' + faltan.join(', ') + ' del cliente ' + c.comercial + '. No se puede emitir hasta completarlo.', fix: '#/clientes/' + c.id + '/editar', faltan },
  ];
};
T.retentionReasons = (inv) => {
  if (inv.estado === 'APROBADA') return [];
  const c = T.client(inv.clientId);
  const t = T.totals(inv);
  const r = [];
  if (t.total > T.db.config.umbralImporte) r.push('importe alto (' + T.money(t.total) + ' EUR supera ' + T.money(T.db.config.umbralImporte) + ' EUR)');
  const dias = T.invDays(inv);
  if (dias !== Number(c.condiciones)) r.push('vencimiento fuera de lo habitual (' + dias + ' días; habitual: ' + c.condiciones + ')');
  return r;
};
// Emite una factura. Devuelve la comunicación de envío o null si ya estaba emitida.
T.emit = (inv, opts = {}) => {
  if (inv.numero) return null;
  const me = T.me();
  const c = T.client(inv.clientId);
  const fecha = opts.fecha || T.TODAY;
  inv.serie = inv.serie && T.db.config.series.find((s) => s.codigo === inv.serie) ? inv.serie : T.serieFor('ORDINARIA', fecha);
  inv.numero = T.nextNumber(inv.serie);
  inv.emision = fecha;
  inv.vencimiento = T.addDays(fecha, T.invDays(inv));
  inv.estado = 'EMITIDA';
  inv.snap = T.snapshot(c);
  inv.history.push({ fecha, texto: 'EMITIDA (número ' + inv.numero + ')' + (opts.auto ? ' por la generación mensual' : ' por ' + me.name) });
  T.timeline(inv.clientId, 'Factura ' + inv.numero + ' emitida', fecha);
  T.audit('Emitir factura', 'Factura ' + inv.numero, c.comercial, [{ campo: 'estado', antes: 'BORRADOR', despues: 'EMITIDA' }, { campo: 'numero', antes: '', despues: inv.numero }], opts.auto ? null : undefined);
  return T.sendComm(inv, 'FACTURA', { fecha });
};

/* ---------- Rectificaciones (BR-09) ---------- */
// Precio vigente de cada línea tras las rectificaciones ya emitidas.
T.effPrice = (inv, i) => {
  const rs = T.db.invoices.filter((r) => r.rectifica === inv.id).sort((a, b) => (a.numero || '').localeCompare(b.numero || ''));
  let p = inv.lines[i].precio;
  rs.forEach((r) => r.lines.forEach((l) => { if (l.idx === i && l.nuevo !== undefined) p = l.nuevo; }));
  return p;
};
// Líneas de la rectificativa: diferencia de bases e impuestos redondeados, igual en vista previa y emisión.
T.rectDelta = (inv, nuevos) => {
  const lines = [];
  inv.lines.forEach((l, i) => {
    const cur = T.effPrice(inv, i);
    const nuevo = nuevos[i];
    if (!Number.isFinite(nuevo) || T.r2(nuevo) === T.r2(cur)) return;
    const cb = T.lineBase({ ...l, precio: cur }), nb = T.lineBase({ ...l, precio: nuevo });
    const ct = T.r2((cb * l.iva) / 100), nt = T.r2((nb * l.iva) / 100);
    lines.push({ concepto: 'Rectificación: ' + l.concepto, cantidad: 1, precio: T.r2(nb - cb), descuento: 0, iva: l.iva, fixedTax: T.r2(nt - ct), idx: i, nuevo });
  });
  return { lines, total: T.totals({ lines }).total };
};

/* ---------- Aprobaciones ---------- */
T.APPROVAL_TYPES = { DESCUENTO: 'Descuentos', FACTURA_RETENIDA: 'Facturas retenidas', REVISION_TARIFA: 'Revisiones de tarifa', OPERACION_FACTURA: 'Operaciones sobre facturas', EXCEPCION: 'Excepciones comerciales' };
T.appr = (id) => T.db.approvals.find((a) => a.id === id);
T.isOpenAppr = (a) => ['PENDIENTE', 'ESCALADA', 'INFO_SOLICITADA'].includes(a.estado);
// Acciones permitidas para un usuario sobre una solicitud (matriz de permisos).
T.allowedActions = (a, u = T.me()) => {
  if (!T.isAdmin(u) || !T.isOpenAppr(a) || a.solicitante === u.id) return [];
  const superOnly = a.requiereSuper || a.estado === 'ESCALADA';
  if (superOnly && !T.isSuper(u)) return a.estado === 'ESCALADA' ? [] : ['ESCALAR'];
  const acts = ['APROBAR', 'CONDICION', 'RECHAZAR'];
  if (a.tipo === 'FACTURA_RETENIDA' && a.estado !== 'INFO_SOLICITADA') acts.push('INFO');
  if (!T.isSuper(u) && a.estado !== 'ESCALADA') acts.push('ESCALAR');
  return acts;
};
T.canDecide = (a, u = T.me()) => {
  if (!T.isAdmin(u)) return { ok: false, why: 'Solo un Administrador puede decidir.' };
  if (!T.isOpenAppr(a)) return { ok: false, why: 'La solicitud ya está resuelta.' };
  if (a.solicitante === u.id) return { ok: false, why: 'No puedes aprobar una solicitud hecha por ti (BR-12).' };
  const acts = T.allowedActions(a, u);
  if (!acts.includes('APROBAR')) return { ok: false, escalar: acts.includes('ESCALAR'), why: a.estado === 'ESCALADA' ? 'Escalada: la decisión corresponde al Superadministrador.' : 'Supera el umbral: la decisión final corresponde al Superadministrador. Puedes escalarla.' };
  return { ok: true };
};
T.requestApproval = (o) => {
  const me = T.me();
  const a = { id: T.uid('ap'), fecha: T.TODAY, estado: 'PENDIENTE', solicitante: me.id, requiereSuper: false, hilo: [], ...o };
  T.db.approvals.unshift(a);
  const to = T.activeUsers().filter((u) => u.id !== me.id && (a.requiereSuper ? T.isSuper(u) : T.isAdmin(u))).map((u) => u.id);
  T.notify(to, 'Nueva solicitud: ' + a.resumen + ' · ' + T.cname(a.clientId), '#/aprobaciones/' + a.id, 'APROBACION');
  T.audit('Solicitar aprobación', 'Solicitud ' + a.id, a.resumen + ' · ' + T.cname(a.clientId), [{ campo: 'estado', antes: '', despues: 'PENDIENTE' }]);
  return a;
};
T.EFFECT = (a) => {
  const p = a.payload;
  if (a.tipo === 'DESCUENTO') return 'Se aplicará un descuento de ' + (p.tipo === 'PORCENTAJE' ? p.valor + ' %' : T.money(p.valor) + ' EUR/mes') + ' del ' + T.dmy(p.desde) + ' al ' + T.dmy(p.hasta) + ' en las mensualidades que se generen.';
  if (a.tipo === 'FACTURA_RETENIDA') return 'La factura quedará aprobada y pendiente de emitir por quien la solicitó.';
  if (a.tipo === 'REVISION_TARIFA') return p.desde > T.TODAY ? 'La tarifa pasará a ' + T.money(p.nuevo) + ' EUR/mes a partir del ' + T.dmy(p.desde) + '. Hasta entonces se mantiene ' + T.money(p.anterior) + '.' : 'La tarifa pasará a ' + T.money(p.nuevo) + ' EUR/mes desde hoy.';
  if (a.tipo === 'OPERACION_FACTURA') return { RECTIFICAR: 'Se emitirá una factura rectificativa vinculada a la original, que no se modifica (BR-09).', ANULAR: 'La factura quedará anulada.', INCOBRABLE: 'La deuda pendiente se declarará incobrable.', CANCELAR: 'La deuda pendiente se cancelará.' }[p.op];
  return 'Se aplicará la excepción comercial en la primera factura del cliente.';
};
// Decide una solicitud. Lanza un error si la acción no está permitida o no puede aplicarse; en ese caso no cambia nada.
T.decide = (a, accion, motivo = '', condicion = '') => {
  const me = T.me();
  if (!T.allowedActions(a, me).includes(accion)) throw new Error('No tienes permiso para esta acción.');
  const prev = a.estado;
  if (accion === 'ESCALAR') {
    a.estado = 'ESCALADA'; a.requiereSuper = true;
    T.notify(T.activeUsers().filter((u) => T.isSuper(u)).map((u) => u.id), 'Solicitud escalada por ' + me.name + ': ' + a.resumen + ' · ' + T.cname(a.clientId), '#/aprobaciones/' + a.id, 'APROBACION');
  } else if (accion === 'INFO') {
    a.estado = 'INFO_SOLICITADA';
    a.hilo = a.hilo || [];
    a.hilo.push({ autor: me.id, fecha: T.now(), texto: motivo });
    T.notify([a.solicitante], me.name + ' pide más información: ' + a.resumen, '#/solicitudes/' + a.id, 'APROBACION', true);
  } else if (accion === 'RECHAZAR') {
    a.estado = 'RECHAZADA';
    if (a.tipo === 'FACTURA_RETENIDA') { const inv = T.inv(a.payload.invId); if (inv) { inv.estado = 'BORRADOR'; inv.history.push({ fecha: T.TODAY, texto: 'Rechazada por ' + me.name + ': ' + motivo }); } }
    T.notify([a.solicitante], 'Solicitud rechazada: ' + a.resumen + ' · ' + T.cname(a.clientId), '#/solicitudes/' + a.id, 'APROBACION');
  } else {
    T.applyApproval(a); // si falla, lanza el error antes de cambiar el estado
    a.estado = accion === 'CONDICION' ? 'APROBADA_CON_CONDICION' : 'APROBADA';
    if (accion === 'CONDICION') {
      T.db.tasks.push({ id: T.uid('t'), clientId: a.clientId, texto: 'Cumplir condición de aprobación: ' + condicion, fecha: T.addDays(T.TODAY, 30), responsable: a.solicitante, hecha: false });
    }
    T.notify([a.solicitante], 'Solicitud aprobada' + (condicion ? ' con condición' : '') + ': ' + a.resumen + ' · ' + T.cname(a.clientId), a.tipo === 'FACTURA_RETENIDA' ? '#/facturas/' + a.payload.invId + '/emitir' : '#/solicitudes/' + a.id, 'APROBACION');
  }
  a.decision = { por: me.id, fecha: T.now(), motivo, condicion, accion };
  T.audit({ APROBAR: 'Aprobar', CONDICION: 'Aprobar con condición', RECHAZAR: 'Rechazar', ESCALAR: 'Escalar', INFO: 'Solicitar información' }[accion] + ' solicitud',
    'Solicitud ' + a.id, a.resumen + ' · ' + T.cname(a.clientId),
    [{ campo: 'estado', antes: prev, despues: a.estado }, ...(motivo ? [{ campo: 'motivoDecision', antes: '', despues: motivo }] : []), ...(condicion ? [{ campo: 'condicion', antes: '', despues: condicion }] : [])]);
  T.db.notifications.forEach((n) => { if (n.link === '#/aprobaciones/' + a.id && n.userId === me.id) { n.leida = true; n.resuelta = true; } });
  T.save();
};
// Respuesta del solicitante a «Solicitar información».
T.replyInfo = (a, texto, retirar) => {
  const me = T.me();
  a.hilo = a.hilo || [];
  a.hilo.push({ autor: me.id, fecha: T.now(), texto });
  const decider = a.decision && a.decision.por;
  if (retirar) {
    a.estado = 'RETIRADA';
    if (a.tipo === 'FACTURA_RETENIDA') { const inv = T.inv(a.payload.invId); if (inv) { inv.estado = 'BORRADOR'; inv.history.push({ fecha: T.TODAY, texto: 'Retirada de aprobación para corregirla' }); } }
  } else a.estado = 'PENDIENTE';
  T.notify([decider], me.name + (retirar ? ' ha retirado la solicitud: ' : ' ha respondido: ') + a.resumen, '#/aprobaciones/' + a.id, 'APROBACION');
  T.audit(retirar ? 'Retirar solicitud' : 'Responder solicitud', 'Solicitud ' + a.id, texto, [{ campo: 'estado', antes: 'INFO_SOLICITADA', despues: a.estado }]);
  T.db.notifications.forEach((n) => { if (n.link === '#/solicitudes/' + a.id && n.userId === me.id) { n.leida = true; n.resuelta = true; } });
  T.save();
};
T.applyApproval = (a) => {
  const c = T.client(a.clientId);
  const p = a.payload;
  if (a.tipo === 'DESCUENTO') {
    const s = c.subs.find((x) => x.id === p.subId) || c.subs[0];
    if (!s) throw new Error('El cliente ya no tiene esa suscripción.');
    s.descuentos.push({ id: a.id, tipo: p.tipo, valor: p.valor, desde: p.desde, hasta: p.hasta, motivo: p.motivo });
    T.timeline(c.id, 'Descuento ' + (p.tipo === 'PORCENTAJE' ? p.valor + ' %' : T.money(p.valor) + ' EUR') + ' aprobado (' + T.me().name + ')');
  } else if (a.tipo === 'FACTURA_RETENIDA') {
    const inv = T.inv(p.invId);
    if (!inv || inv.estado !== 'RETENIDA') throw new Error('La factura ya no está retenida.');
    inv.estado = 'APROBADA';
    inv.history.push({ fecha: T.TODAY, texto: 'APROBADA por ' + T.me().name + ' · pendiente de emitir' });
    T.timeline(c.id, 'Factura puntual de ' + T.money(T.totals(inv).total) + ' EUR aprobada');
  } else if (a.tipo === 'REVISION_TARIFA') {
    const s = c.subs.find((x) => x.id === p.subId) || c.subs[0];
    if (!s) throw new Error('El cliente ya no tiene esa suscripción.');
    if (s.precioBase === undefined) s.precioBase = s.precio;
    s.cambios = (s.cambios || []).filter((x) => x.desde !== p.desde);
    s.cambios.push({ desde: p.desde, anterior: T.subPrice(s, p.desde), nuevo: p.nuevo });
    s.precio = T.subPrice(s, T.TODAY);
    T.timeline(c.id, 'Tarifa revisada: ' + T.money(p.anterior) + ' → ' + T.money(p.nuevo) + ' EUR/mes desde ' + T.dmy(p.desde));
  } else if (a.tipo === 'OPERACION_FACTURA') {
    const inv = T.inv(p.invId);
    if (!inv) throw new Error('La factura ya no existe.');
    if (T.CLOSED.includes(inv.estado)) throw new Error('La factura ya está cerrada (' + inv.estado + ').');
    if (p.baseTotal !== undefined && T.r2(p.baseTotal) !== T.netTotal(inv)) throw new Error('La factura ha cambiado desde la solicitud (importe vigente ' + T.money(T.netTotal(inv)) + '). Rechaza esta solicitud y pide una nueva.');
    if (p.op === 'RECTIFICAR') {
      const nuevos = inv.lines.map((l, i) => (p.nuevas[i] ? p.nuevas[i].precio : NaN));
      const d = T.rectDelta(inv, nuevos);
      if (!d.lines.length) throw new Error('La rectificación no cambia ningún importe.');
      const serie = T.serieFor('RECTIFICATIVA');
      const numero = T.nextNumber(serie);
      const r = {
        id: T.uid('i'), numero, serie, tipo: 'RECTIFICATIVA', estado: 'EMITIDA', rectifica: inv.id, clientId: inv.clientId, snap: inv.snap || T.snapshot(c),
        emision: T.TODAY, vencimiento: T.TODAY, lines: d.lines, pagado: 0, comms: [], history: [{ fecha: T.TODAY, texto: 'EMITIDA como rectificativa de ' + inv.numero + ' (BR-09)' }],
        recordatorios: { suspendidos: false }, creadoPor: a.solicitante, motivo: p.motivo,
      };
      T.db.invoices.push(r);
      T._rmap = null;
      T.sendComm(r, 'FACTURA');
      inv.history.push({ fecha: T.TODAY, texto: 'Rectificada por ' + r.numero + ' (' + T.money(d.total) + ' EUR)' });
      T.timeline(c.id, 'Factura rectificativa ' + r.numero + ' sobre ' + inv.numero);
      if (T.credit(inv) > 0) T.timeline(c.id, 'Saldo a favor del cliente: ' + T.money(T.credit(inv)) + ' EUR (' + inv.numero + ')');
    } else {
      const est = { ANULAR: 'ANULADA', INCOBRABLE: 'INCOBRABLE', CANCELAR: 'DEUDA_CANCELADA' }[p.op];
      inv.estado = est;
      inv.cierre = { fecha: T.TODAY, pendiente: T.r2(T.netTotal(inv) - (inv.pagado || 0)), motivo: p.motivo };
      inv.history.push({ fecha: T.TODAY, texto: est.replace('_', ' ') + ' · ' + p.motivo });
      T.timeline(c.id, 'Factura ' + inv.numero + ': ' + est.replace('_', ' ').toLowerCase());
    }
  } else if (a.tipo === 'EXCEPCION') {
    c.excepcion = { ...(c.excepcion || {}), tipo: p.tipo, estado: 'APROBADA' };
    T.timeline(c.id, 'Excepción comercial ' + (p.tipo === 'PRIMER_MES_GRATIS' ? 'primer mes gratis' : 'sin prorrateo') + ' aprobada');
  }
};

/* ---------- Conciliación ---------- */
T.mov = (id) => T.db.movements.find((m) => m.id === id);
T.movAssigned = (m) => T.r2(m.asignaciones.reduce((s, a) => s + a.importe, 0));
T.movLeft = (m) => T.r2(m.importe - T.movAssigned(m));
// Un usuario puede tocar un movimiento si todas sus asignaciones son de clientes que ve.
T.canTouchMov = (m, u = T.me()) => T.isAdmin(u) || m.asignaciones.every((a) => T.canSeeInv(T.inv(a.invId), u));
T.reconcile = (m, asign, dejarDiferencia) => {
  const me = T.me();
  const add = asign.filter((a) => a.importe > 0);
  add.forEach((a) => {
    const inv = T.inv(a.invId);
    if (!T.canSeeInv(inv, me)) throw new Error('No puedes conciliar facturas de clientes que no tienes asignados.');
    if (a.importe > T.pending(inv) + 0.005) throw new Error('El importe asignado a ' + inv.numero + ' supera lo pendiente.');
  });
  if (T.r2(add.reduce((s, a) => s + a.importe, 0)) > T.movLeft(m) + 0.005) throw new Error('Has asignado más de lo que queda del movimiento.');
  const prev = m.estado;
  add.forEach((a) => {
    const inv = T.inv(a.invId);
    inv.pagado = T.r2((inv.pagado || 0) + a.importe);
    inv.history.push({ fecha: T.TODAY, texto: 'Cobro de ' + T.money(a.importe) + ' EUR conciliado (' + m.fuente + ' ' + T.dm(m.fecha) + ')' });
    T.timeline(inv.clientId, 'Cobro ' + T.money(a.importe) + ' EUR conciliado con ' + inv.numero);
    const ex = m.asignaciones.find((x) => x.invId === a.invId);
    if (ex) ex.importe = T.r2(ex.importe + a.importe); else m.asignaciones.push({ invId: a.invId, importe: a.importe });
  });
  m.diferencia = T.movLeft(m);
  m.estado = m.diferencia > 0.005 ? (dejarDiferencia ? 'DIFERENCIA_PENDIENTE' : 'PENDIENTE_CONCILIACION') : 'CONCILIADO';
  m.conciliadoPor = me.name;
  m.fechaConciliacion = T.now();
  T.audit('Conciliar movimiento', 'Movimiento ' + m.id, m.fuente + ' ' + T.money(m.importe) + ' EUR', [{ campo: 'estado', antes: prev, despues: m.estado }, { campo: 'asignado', antes: '', despues: T.money(T.movAssigned(m)) }]);
  T.save();
};
T.undoReconcile = (m, motivo) => {
  const me = T.me();
  if (!T.canTouchMov(m, me)) throw new Error('El movimiento incluye facturas de clientes que no tienes asignados.');
  m.asignaciones.forEach((a) => {
    const inv = T.inv(a.invId);
    if (!inv) return;
    inv.pagado = T.r2(Math.max(0, (inv.pagado || 0) - a.importe));
    inv.history.push({ fecha: T.TODAY, texto: 'Conciliación deshecha por ' + me.name + ': ' + motivo });
  });
  m.deshechos.push({ fecha: T.now(), por: me.name, motivo, asignaciones: m.asignaciones });
  const prev = m.estado;
  m.asignaciones = [];
  m.estado = 'PENDIENTE_CONCILIACION';
  m.diferencia = 0;
  T.audit('Deshacer conciliación', 'Movimiento ' + m.id, motivo, [{ campo: 'estado', antes: prev, despues: 'PENDIENTE_CONCILIACION' }]);
  T.save();
};

/* ---------- Incidencias ---------- */
T.incident = (id) => T.db.incidents.find((i) => i.id === id);
T.canSeeIncident = (i, u = T.me()) => !!i && T.canSeeClient(T.client(i.clientId), u);
T.createIncident = (o, silent) => {
  T.db.incCounter = (T.db.incCounter || 42) + 1;
  const id = 'INC-' + T.pad(T.db.incCounter, 4);
  const me = T.me();
  T.db.incidents.unshift({ id, estado: 'ABIERTA', prioridad: 'MEDIA', creada: T.now(), comentarios: [], responsable: me ? me.id : o.responsable, ...o });
  if (o.responsable && me && o.responsable !== me.id) T.notify([o.responsable], 'Nueva incidencia asignada: ' + id + ' · ' + o.titulo, '#/incidencias/' + id, 'INCIDENCIA');
  else if (silent) T.notify([o.responsable || (me && me.id)], o.titulo + ': ' + T.cname(o.clientId), '#/incidencias/' + id, 'ENTREGA', true);
  T.timeline(o.clientId, 'Incidencia ' + id + ' abierta: ' + o.titulo);
  T.audit('Crear incidencia', 'Incidencia ' + id, o.titulo, [{ campo: 'estado', antes: '', despues: 'ABIERTA' }]);
  return id;
};

/* ---------- Avisos (respetan las preferencias de recepción) ---------- */
T.NOTIF_CAT = { APROBACION: 'Aprobaciones', ENTREGA: 'Incidencias y menciones', INCIDENCIA: 'Incidencias y menciones', MENCION: 'Incidencias y menciones', ALERTA: 'Alertas configuradas', COBRO: 'Pagos', VENCIMIENTO: 'Vencimientos' };
T.notify = (userIds, texto, link, tipo = 'AVISO', accion = false) => {
  [...new Set(userIds)].filter(Boolean).forEach((uid) => {
    const cat = T.NOTIF_CAT[tipo];
    const pr = cat && T.db.prefs[uid] && T.db.prefs[uid][cat];
    if (pr) {
      if (pr.correo) (T.db.mailLog = T.db.mailLog || []).unshift({ fecha: T.now(), userId: uid, texto });
      if (!pr.app && cat !== 'Aprobaciones') return; // los avisos de aprobación se muestran siempre
    }
    T.db.notifications.unshift({ id: T.uid('n'), userId: uid, fecha: T.now(), tipo, texto, link, leida: false, resuelta: false, accion });
  });
};
T.unread = (u = T.me()) => T.db.notifications.filter((n) => n.userId === u.id && !n.leida).length;
// Registro de auditoría de solo anexado (NFR-09).
T.audit = (accion, entidad, detalle, cambios = [], user) => {
  const me = T.me();
  T.db.audit.unshift({ id: T.uid('au'), ts: T.now(), user: user === null ? null : me ? me.id : null, accion, entidad, detalle, cambios });
};

/* ---------- Tareas ---------- */
T.myTasks = (u = T.me()) => T.db.tasks.filter((t) => !t.hecha && t.responsable === u.id).sort((a, b) => a.fecha.localeCompare(b.fecha));
T.completeTask = (t) => {
  t.hecha = true;
  t.completada = { por: T.me().id, fecha: T.TODAY };
  T.timeline(t.clientId, 'Tarea completada: ' + t.texto);
  T.audit('Completar tarea', 'Tarea ' + t.id, t.texto + ' · ' + T.cname(t.clientId), [{ campo: 'estado', antes: 'PENDIENTE', despues: 'COMPLETADA' }]);
};

/* ---------- Alertas ---------- */
T.ALERT_RULES = {
  DIAS_VENCIDA: { label: 'Factura vencida más de N días', unidad: 'días', preview: (n) => 'Avisar cuando una factura lleve más de ' + n + ' días vencida.' },
  IMPORTE_PENDIENTE: { label: 'Importe pendiente de un cliente superior a N', unidad: 'EUR', preview: (n) => 'Avisar cuando un cliente acumule más de ' + T.money(n) + ' EUR pendientes.' },
  COBRO_SIN_CONCILIAR: { label: 'Cobro sin conciliar más de N días', unidad: 'días', preview: (n) => 'Avisar cuando un movimiento lleve más de ' + n + ' días sin conciliar.' },
};
T.evalAlert = (al) => {
  const hits = [];
  if (al.regla === 'DIAS_VENCIDA') {
    T.db.invoices.filter(T.isOverdue).forEach((i) => { const d = T.daysBetween(i.vencimiento, T.TODAY); if (d > al.umbral) hits.push({ key: i.id, txt: i.numero + ' · ' + T.cname(i.clientId) + ' · ' + d + ' días', link: '#/facturas/' + i.id }); });
  } else if (al.regla === 'IMPORTE_PENDIENTE') {
    T.db.clients.forEach((c) => { const p = T.clientPending(c.id); if (p > al.umbral) hits.push({ key: c.id, txt: c.comercial + ' · ' + T.money(p) + ' EUR', link: '#/clientes/' + c.id }); });
  } else if (al.regla === 'COBRO_SIN_CONCILIAR') {
    T.db.movements.filter((m) => m.estado === 'PENDIENTE_CONCILIACION').forEach((m) => { const d = T.daysBetween(m.fecha, T.TODAY); if (d > al.umbral) hits.push({ key: m.id, txt: m.fuente + ' ' + T.money(m.importe) + ' EUR · ' + d + ' días', link: '#/cobros/' + m.id }); });
  }
  return hits;
};
// Genera avisos para los casos nuevos de cada alerta activa (sin repetir los ya avisados).
T.runAlerts = () => {
  T.db.alertSent = T.db.alertSent || {};
  const admins = T.activeUsers().filter((u) => T.isAdmin(u)).map((u) => u.id);
  let n = 0;
  T.db.alerts.filter((a) => a.activa).forEach((al) => {
    T.evalAlert(al).forEach((h) => {
      const k = al.id + ':' + al.umbral + ':' + h.key;
      if (T.db.alertSent[k]) return;
      T.db.alertSent[k] = T.TODAY;
      T.notify(admins, 'Alerta ' + al.regla + ': ' + h.txt, h.link, 'ALERTA');
      n++;
    });
  });
  return n;
};
T.clientPending = (cid) => T.r2(T.db.invoices.filter((i) => i.clientId === cid).reduce((s, i) => s + T.pending(i), 0));

/* ---------- Recordatorios programados ---------- */
// Próximo recordatorio según la política vigente: previo (N días antes), aviso al vencer (+N días) y repetición cada N días.
T.nextReminder = (inv) => {
  if (!T.isEmitted(inv) || inv.tipo === 'RECTIFICATIVA' || T.pending(inv) <= 0 || (inv.recordatorios && inv.recordatorios.suspendidos)) return null;
  const cfg = T.db.config;
  const sent = (t) => inv.comms.filter((c) => c.tipo === t).map((c) => c.fecha).sort();
  const previo = T.addDays(inv.vencimiento, -cfg.recordatorioPrevio);
  if (!sent('RECORDATORIO_PREVIO').length && T.TODAY < inv.vencimiento) return { tipo: 'RECORDATORIO_PREVIO', fecha: previo > T.TODAY ? previo : T.TODAY };
  const avisos = sent('AVISO_IMPAGO');
  const first = T.addDays(inv.vencimiento, cfg.recordatorioVencimiento);
  const fecha = avisos.length ? T.addDays(avisos[avisos.length - 1], cfg.impagoCada) : first;
  return { tipo: 'AVISO_IMPAGO', fecha };
};
T.runReminders = (day) => {
  let n = 0;
  T.db.invoices.forEach((inv) => {
    const r = T.nextReminder(inv);
    if (r && r.fecha <= day) { T.sendComm(inv, r.tipo, { fecha: day }); n++; }
  });
  return n;
};

/* ---------- Tareas diarias: programaciones, generación mensual, recordatorios ---------- */
T.applySchedules = (day) => {
  // Configuración programada (BR-11)
  if (T.db.configPending && T.db.configPending.desde <= day) {
    const series = T.db.config.series;
    T.db.config = { ...T.db.configPending.cfg, series };
    T.audit('Aplicar configuración programada', 'ConfiguracionSistema', 'Vigente desde ' + T.dmy(day), [], null);
    T.db.configPending = null;
  }
  T.db.clients.forEach((c) => {
    if (c.estado === 'PENDIENTE_ACTIVACION' && c.inicio <= day && T.fiscalOk(c)) { c.estado = 'ACTIVO'; T.timeline(c.id, 'Cliente activado (fecha de inicio)', day); }
    c.subs.forEach((s) => {
      if (s.estado === 'PENDIENTE' && s.desde <= day) s.estado = 'ACTIVA';
      const p = T.subPrice(s, day);
      if (p !== s.precio) { s.precio = p; T.timeline(c.id, 'Nueva tarifa vigente: ' + T.money(p) + ' EUR/mes', day); }
      if (s.pausa && s.pausa.desde <= day && s.estado === 'ACTIVA' && !(s.pausa.hasta && s.pausa.hasta <= day)) {
        s.estado = 'PAUSADA'; T.timeline(c.id, 'Suscripción ' + s.plan + ' en pausa', day);
      }
      if (s.pausa && s.pausa.hasta && s.pausa.hasta <= day && s.estado === 'PAUSADA') {
        s.estado = 'ACTIVA'; s.pausa = null;
        T.timeline(c.id, 'Suscripción ' + s.plan + ' reactivada (fin de la pausa)', day);
        T.notify([c.responsable], 'Se reactiva la suscripción ' + s.plan + ' de ' + c.comercial, '#/clientes/' + c.id, 'AVISO');
      }
      if (s.baja && s.baja.desde <= day && s.estado !== 'BAJA') { s.estado = 'BAJA'; T.timeline(c.id, 'Baja de ' + s.plan + ' efectiva', day); }
    });
  });
};
// Genera las mensualidades del periodo (BR-14, BR-17, CU-07/08): prorrateo único, excepciones y descuentos aprobados.
T.generateMonth = (ym) => {
  const first = ym + '-01', dim = T.daysInMonth(first), last = ym + '-' + String(dim).padStart(2, '0');
  let n = 0, err = 0;
  T.db.clients.forEach((c) => {
    if (!['ACTIVO', 'PENDIENTE_ACTIVACION'].includes(c.estado)) return;
    c.subs.forEach((s) => {
      if (s.estado !== 'ACTIVA' || s.desde > last) return;
      if (T.db.invoices.some((i) => i.subId === s.id && i.periodo === ym)) return;
      if (!T.fiscalOk(c)) { err++; T.notify([c.responsable], 'No se ha generado la mensualidad de ' + c.comercial + ': faltan datos fiscales', '#/clientes/' + c.id + '/editar', 'VENCIMIENTO'); return; }
      const exc = c.excepcion && c.excepcion.estado === 'APROBADA' ? c.excepcion.tipo : null;
      const firstMonth = s.desde.slice(0, 7) === ym;
      if (firstMonth && exc === 'PRIMER_MES_GRATIS') { T.timeline(c.id, 'Primer mes gratis (' + T.monthName(ym) + '): no se factura', first); return; }
      // CU-11 FA-4: con «sin prorrateo» el mes de alta no se factura; la mensualidad completa empieza el mes siguiente.
      if (firstMonth && exc === 'SIN_PRORRATEO') { T.timeline(c.id, 'Sin prorrateo (' + T.monthName(ym) + '): el mes de alta no se factura', first); return; }
      let precio = T.subPrice(s, first), concepto = s.plan + ' ' + T.MONTHS[Number(ym.slice(5)) - 1];
      if (firstMonth && s.desde > first) {
        const days = dim - Number(s.desde.slice(8)) + 1;
        precio = T.r2((precio * days) / dim);
        concepto += ' (prorrateo ' + days + '/' + dim + ', BR-17)';
      }
      const d = s.descuentos.filter((x) => x.desde <= first && x.hasta >= first).pop(); // el último aprobado prevalece
      const descuento = d ? (d.tipo === 'PORCENTAJE' ? d.valor : T.r2((d.valor / precio) * 100)) : 0;
      const inv = {
        id: T.uid('i'), numero: null, serie: T.serieFor('ORDINARIA', first), clientId: c.id, subId: s.id, tipo: 'RECURRENTE', estado: 'BORRADOR', periodo: ym, dias: c.condiciones,
        lines: [{ concepto, cantidad: 1, precio, descuento, iva: T.db.config.impuestos[0] }], pagado: 0, comms: [], history: [], recordatorios: { suspendidos: false }, creadoPor: null,
      };
      T.db.invoices.push(inv);
      T.emit(inv, { fecha: first, auto: true });
      n++;
    });
  });
  T.db.monitor.generacion = { ts: first + 'T06:00', estado: err ? 'COMPLETADA_CON_AVISOS' : 'COMPLETADA', errores: err, n };
  T.db.lastGenerated = ym;
  T.audit('Generación mensual', 'EjecucionTarea ' + ym, n + ' facturas, ' + err + ' omitidas', [], null);
  return n;
};
T.dailyJobs = (day) => {
  T.applySchedules(day);
  if (day.endsWith('-01') && (T.db.lastGenerated || '') < day.slice(0, 7)) T.generateMonth(day.slice(0, 7));
  T.runReminders(day);
  T.runAlerts();
};
// Avanza la fecha de la demostración ejecutando las tareas de cada día.
T.advanceTo = (target) => {
  if (!target || target <= T.TODAY) return 0;
  let d = T.TODAY, days = 0;
  while (d < target && days < 400) {
    d = T.addDays(d, 1);
    T.db.today = d;
    T.dailyJobs(d);
    days++;
  }
  T.audit('Avanzar fecha de la demostración', 'Demostración', 'Nueva fecha: ' + T.dmy(d), [], null);
  T.save();
  return days;
};

/* ---------- Invitaciones ---------- */
T.createInvite = (u) => {
  const token = T.uid('inv');
  T.db.invites = T.db.invites || {};
  Object.keys(T.db.invites).forEach((k) => { if (T.db.invites[k].userId === u.id) delete T.db.invites[k]; });
  T.db.invites[token] = { userId: u.id, exp: Date.now() + 7 * 86400000 };
  return token;
};
