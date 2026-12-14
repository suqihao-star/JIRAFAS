/* UI-16 Cobros y conciliación · UI-17 Incidencias */
'use strict';

const OPEN_MOV = ['PENDIENTE_CONCILIACION', 'DIFERENCIA_PENDIENTE'];
T.views.payments = {
  menu: 'payments',
  render(p) {
    const tab = p.tab === 'realizadas' ? 'realizadas' : 'pendientes';
    const movId = p.tab && p.tab.startsWith('m-') ? p.tab : T.ui.payMov || null;
    const visible = (m) => T.isAdmin() || T.canTouchMov(m);
    const pend = T.db.movements.filter((m) => OPEN_MOV.includes(m.estado) && visible(m)).sort((a, b) => b.fecha.localeCompare(a.fecha));
    const done = T.db.movements.filter((m) => m.estado === 'CONCILIADO' && (T.isAdmin() || m.asignaciones.some((a) => T.canSeeInv(T.inv(a.invId)))))
      .sort((a, b) => (b.fechaConciliacion || b.fecha).localeCompare(a.fechaConciliacion || a.fecha));
    const sel = movId && T.mov(movId);
    const open = sel && OPEN_MOV.includes(sel.estado) && visible(sel);
    let body;
    if (tab === 'pendientes') {
      const cols = open ? [{ h: 'Fecha' }, { h: 'Concepto' }, { h: 'Importe', r: 1 }] : [{ h: 'Fecha' }, { h: 'Fuente' }, { h: 'Importe', r: 1 }, { h: 'Concepto' }, { h: 'Referencia' }, { h: '' }];
      body = `<div class="${open ? 'split' : ''}">
        <section class="card">${T.table(cols,
          pend.map((m) => {
            const left = m.estado === 'DIFERENCIA_PENDIENTE' ? '<div class="small">' + T.money(T.movLeft(m)) + ' sin asignar</div>' : '';
            return open
              ? `<tr class="${sel.id === m.id ? 'sel' : ''}"><td>${T.dm(m.fecha)}</td><td><button class="linkbtn" data-act="pick" data-id="${m.id}" aria-pressed="${sel.id === m.id}">${T.esc(m.concepto)}</button>${left}</td><td class="r">${T.money(m.importe)}</td></tr>`
              : `<tr><td>${T.dm(m.fecha)}</td><td>${m.fuente}</td><td class="r">${T.money(m.importe)} EUR</td><td>${T.esc(m.concepto)}${left}</td><td>${T.esc(m.referencia || '(sin referencia)')}</td><td class="r"><button class="btn sm" data-act="pick" data-id="${m.id}">Conciliar</button></td></tr>`;
          }), 'No hay movimientos pendientes de conciliar.')}
          <p class="small">Los movimientos llegan de Stripe, Revolut y del banco. Si la referencia o el concepto coinciden con una factura, se propone la asociación.</p></section>
        ${open ? T.views.payments.panel(sel) : ''}
      </div>`;
    } else {
      body = '<section class="card">' + T.table([{ h: 'Fecha' }, { h: 'Fuente' }, { h: 'Importe', r: 1 }, { h: 'Facturas' }, { h: 'Conciliado por' }, { h: 'Estado' }, { h: '' }],
        done.map((m) => `<tr><td>${T.dm(m.fecha)}</td><td>${m.fuente}</td><td class="r">${T.money(m.importe)}</td><td>${m.asignaciones.map((a) => { const inv = T.inv(a.invId); return T.canSeeInv(inv) ? T.invLink(inv) + ' (' + T.money(a.importe) + ')' : '<span class="muted">otra cartera</span>'; }).join(', ')}</td><td>${T.esc(m.conciliadoPor || '')}</td><td>${T.badge(m.estado)}</td><td class="r">${T.canTouchMov(m) ? '<button class="btn sm l d" data-act="undo" data-id="' + m.id + '">Deshacer</button>' : ''}</td></tr>`),
        'Aún no hay conciliaciones.') + '<p class="small">«Deshacer» pide un motivo y no borra el registro: queda en la auditoría. Solo puedes deshacer conciliaciones de facturas de tu cartera.</p></section>';
    }
    return T.head('Cobros y conciliación', '<button class="btn" data-act="newMov">Registrar movimiento</button>') +
      T.tabs([['pendientes', 'Pendientes de conciliar', pend.length], ['realizadas', 'Conciliaciones realizadas', done.length]], tab, 'tab', 'Bandejas de cobros') + body;
  },
  panel(m) {
    let st = T.ui.pay && T.ui.pay.mov === m.id ? T.ui.pay : null;
    if (!st) {
      st = T.ui.pay = { mov: m.id, q: '', amounts: {}, sug: null };
      const left = T.movLeft(m);
      const ref = (m.referencia || '').trim();
      const byRef = ref && T.invByNum(ref);
      const nameHit = T.visibleClients().find((c) => c.comercial.length > 3 && T.norm(m.concepto).includes(T.norm(c.comercial.split(' ')[0])));
      if (byRef && T.canSeeInv(byRef) && T.pending(byRef) > 0) {
        st.q = byRef.numero; st.amounts[byRef.id] = Math.min(T.pending(byRef), left); st.sug = 'Coincidencia exacta con la referencia ' + ref + '.';
      } else if (nameHit && m.estado === 'PENDIENTE_CONCILIACION') {
        st.q = nameHit.comercial;
        let rest = left;
        T.db.invoices.filter((i) => i.clientId === nameHit.id && T.pending(i) > 0 && T.invCurrency(i) === 'EUR').sort((a, b) => a.vencimiento.localeCompare(b.vencimiento)).forEach((i) => {
          const a = T.r2(Math.min(rest, T.pending(i))); if (a > 0) { st.amounts[i.id] = a; rest = T.r2(rest - a); }
        });
        if (Object.keys(st.amounts).length) st.sug = 'Sugerida por el nombre del cliente («' + nameHit.comercial + '») y el vencimiento más antiguo.';
      }
    }
    return `<section class="card" id="assoc" aria-labelledby="assoc-h"><h2 id="assoc-h" tabindex="-1">Asociar movimiento de ${T.money(m.importe)} EUR</h2>
      <p class="small">${m.fuente} · ${T.dmy(m.fecha)} · ${T.esc(m.concepto)}${m.referencia ? ' · ref. ' + T.esc(m.referencia) : ''}${m.asignaciones.length ? ' · ya asignado ' + T.money(T.movAssigned(m)) + ' EUR' : ''}</p>
      ${st.sug ? '<div class="alert i"><div>' + T.esc(st.sug) + '<div class="acts"><button class="btn sm" data-act="clearSug">Quitar sugerencia</button></div></div></div>' : ''}
      ${T.field({ label: 'Buscar cliente o factura', name: 'pq', type: 'search', value: st.q, on: 'pq', ph: 'Nombre del cliente o número de factura' })}
      <div id="cands">${T.views.payments.cands(m)}</div>
      <div class="sumgrid" id="assoc-sum" aria-live="polite"></div>
      <div class="btnbar end mt"><button class="btn" data-act="closePanel">Cancelar</button><button class="btn p" data-act="assoc" id="b-assoc">Conciliar</button></div>
    </section>`;
  },
  cands(m) {
    const st = T.ui.pay;
    const n = T.norm(st.q);
    const ok = (i) => i.numero && i.tipo !== 'RECTIFICATIVA' && T.canSeeInv(i) && T.invCurrency(i) === 'EUR' && !T.CLOSED.includes(i.estado);
    const cands = n.length >= 2 ? T.db.invoices.filter((i) => ok(i) && (T.norm(T.cname(i.clientId)).includes(n) || T.norm(i.numero).includes(n))).sort((a, b) => (T.pending(b) > 0) - (T.pending(a) > 0) || a.vencimiento.localeCompare(b.vencimiento)).slice(0, 12) : [];
    Object.keys(st.amounts).forEach((id) => { if (!cands.find((c) => c.id === id)) { const i = T.inv(id); if (i) cands.unshift(i); } });
    return T.table([{ h: 'Factura' }, { h: 'Cliente' }, { h: 'Pendiente', r: 1 }, { h: 'Importe a asignar', r: 1 }],
      cands.map((i) => { const pnd = T.pending(i); return `<tr class="${pnd > 0 ? '' : 'dim'}"><td>${T.esc(i.numero)}</td><td>${T.esc(T.cname(i.clientId))}</td><td class="r">${pnd > 0 ? T.money(pnd) : '0,00 (pagada)'}</td><td class="r" style="width:150px">${pnd > 0 ? '<input type="text" inputmode="decimal" data-input="amt" data-id="' + i.id + '" value="' + (st.amounts[i.id] ? T.money(st.amounts[i.id]) : '') + '" aria-label="Importe a asignar a ' + i.numero + '">' : ''}</td></tr>`; }),
      n.length >= 2 ? 'No hay facturas de tu cartera que coincidan (solo se muestran facturas en EUR).' : 'Escribe al menos 2 letras para buscar.');
  },
  mount(root) {
    if (root.querySelector('#assoc')) {
      T.views.payments.sum();
      if (T.ui.payFocus) { T.ui.payFocus = false; const h = document.getElementById('assoc-h'); h.focus({ preventScroll: true }); h.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    }
  },
  sum() {
    const st = T.ui.pay;
    const m = T.mov(st.mov);
    const left = T.movLeft(m);
    const total = T.r2(Object.values(st.amounts).reduce((s, v) => s + (v || 0), 0));
    const diff = T.r2(left - total);
    const over = Object.entries(st.amounts).find(([id, v]) => v > T.pending(T.inv(id)) + 0.005);
    const bad = document.querySelectorAll('#cands input.is-err').length;
    let html = `<div class="sum3"><div><span>Recibido</span><b>${T.money(left)}</b></div><div><span>Asignado</span><b>${T.money(total)}</b></div><div class="${diff < -0.005 ? 'neg' : ''}"><span>Sin asignar</span><b>${T.money(diff)}</b></div></div>`;
    if (bad) html += '<div class="alert e"><div>Hay importes con un formato no válido. Usa el formato 1.250,00.</div></div>';
    else if (over) html += '<div class="alert e"><div>El importe asignado a ' + T.inv(over[0]).numero + ' supera lo pendiente (' + T.money(T.pending(T.inv(over[0]))) + '). La factura no se marca como pagada de más.</div></div>';
    else if (diff < -0.005) html += '<div class="alert e"><div>Has asignado más de lo que queda del movimiento. Corrige los importes.</div></div>';
    else if (diff > 0.005 && total > 0) html += '<div class="alert w"><div>Quedarán ' + T.money(diff) + ' EUR sin asignar, pendientes de revisión. Podrás asignarlos después desde esta bandeja.</div></div>';
    document.getElementById('assoc-sum').innerHTML = html;
    const btn = document.getElementById('b-assoc');
    const invalid = !!bad || !!over || diff < -0.005 || total <= 0;
    btn.disabled = invalid;
    btn.textContent = invalid ? 'Conciliar' : diff > 0.005 ? 'Conciliar y dejar ' + T.money(diff) + ' EUR pendientes' : 'Conciliar ' + T.money(total) + ' EUR';
    btn.dataset.leave = diff > 0.005 ? '1' : '';
  },
  acts: {
    tab(el) { T.ui.payMov = null; T.ui.pay = null; T.go(el.dataset.k === 'pendientes' ? '#/cobros' : '#/cobros/realizadas'); },
    pick(el) { T.ui.payMov = el.dataset.id; T.ui.pay = null; T.ui.payFocus = true; if (location.hash === '#/cobros') T.refresh(); else T.go('#/cobros'); },
    closePanel() { T.ui.payMov = null; T.ui.pay = null; if (location.hash === '#/cobros') T.refresh(); else T.go('#/cobros'); },
    clearSug() { T.ui.pay.amounts = {}; T.ui.pay.sug = null; T.ui.pay.q = ''; T.ui.payMov = T.ui.pay.mov; T.refresh(); const q = document.querySelector('[name=pq]'); if (q) q.focus(); },
    pq(el) {
      const st = T.ui.pay;
      if (!st) return;
      st.q = el.value;
      const movId = st.mov;
      T.timer('payQ', () => { if (!T.ui.pay || T.ui.pay.mov !== movId) return; const box = document.getElementById('cands'); if (!box) return; box.innerHTML = T.views.payments.cands(T.mov(movId)); T.enhance(box); T.views.payments.sum(); }, 200);
    },
    amt(el) {
      const st = T.ui.pay;
      const raw = el.value.trim();
      const v = T.num(raw);
      el.classList.toggle('is-err', !!raw && !(Number.isFinite(v) && v >= 0));
      el.toggleAttribute('aria-invalid', el.classList.contains('is-err'));
      if (!raw || !(Number.isFinite(v) && v > 0)) delete st.amounts[el.dataset.id]; else st.amounts[el.dataset.id] = T.r2(v);
      st.sug = st.sug && 'Has modificado la sugerencia.';
      T.views.payments.sum();
    },
    assoc(el) {
      el.disabled = true;
      const st = T.ui.pay;
      const m = T.mov(st.mov);
      const leave = !!el.dataset.leave;
      T.reconcile(m, Object.entries(st.amounts).map(([invId, importe]) => ({ invId, importe })), leave);
      T.ui.pay = null; T.ui.payMov = null;
      if (location.hash === '#/cobros') T.refresh(); else T.go('#/cobros');
      T.toast(leave ? 'Movimiento conciliado; ' + T.money(m.diferencia) + ' EUR quedan pendientes de revisión.' : 'Movimiento conciliado.');
    },
    undo(el) {
      const m = T.mov(el.dataset.id);
      T.confirm({ title: 'Deshacer conciliación', text: 'El movimiento de ' + T.money(m.importe) + ' EUR volverá a «pendiente de conciliar» y las facturas recuperarán su importe pendiente. El registro se conserva.', reason: 'Motivo', ok: 'Deshacer conciliación', danger: true,
        onOk: (motivo) => { T.undoReconcile(m, motivo); T.refresh(); T.toast('Conciliación deshecha.'); } });
    },
    newMov() {
      T.modal({
        title: 'Registrar movimiento',
        body: '<div class="formgrid">' + T.field({ label: 'Fecha', name: 'fecha', type: 'date', req: true, value: T.TODAY, attrs: ' max="' + T.TODAY + '"' }) + T.field({ label: 'Fuente', name: 'fuente', type: 'select', options: ['TRANSFERENCIA', 'STRIPE', 'REVOLUT', 'EFECTIVO'] }) +
          T.field({ label: 'Importe (EUR)', name: 'importe', req: true, attrs: ' inputmode="decimal"' }) + T.field({ label: 'Referencia', name: 'referencia', ph: 'Nº de factura, si lo indica' }) + '</div>' + T.field({ label: 'Concepto', name: 'concepto', req: true }),
        foot: '<button class="btn" data-act="close">Cancelar</button><button class="btn p" data-act="ok">Registrar movimiento</button>',
        acts: {
          ok(b) {
            const m = b.closest('.modal');
            T.clearErrors(m);
            const d = T.formData(m);
            const imp = T.numIn(d.importe, 0.01, 1e8);
            if (!d.fecha || d.fecha > T.TODAY) return T.fieldError(m.querySelector('[name=fecha]'), 'Elige una fecha de hoy o anterior.');
            if (!Number.isFinite(imp)) return T.fieldError(m.querySelector('[name=importe]'), 'Escribe un importe mayor que cero (formato 1.250,00).');
            if (!d.concepto.trim()) return T.fieldError(m.querySelector('[name=concepto]'), 'Escribe el concepto.');
            const mv = { id: T.uid('m'), fecha: d.fecha, fuente: d.fuente, importe: T.r2(imp), concepto: d.concepto.trim(), referencia: d.referencia.trim(), estado: 'PENDIENTE_CONCILIACION', asignaciones: [], deshechos: [] };
            T.db.movements.push(mv);
            T.audit('Registrar movimiento', 'Movimiento ' + mv.id, mv.fuente + ' ' + T.money(mv.importe), []);
            T.ui.payMov = mv.id; T.ui.pay = null; T.ui.payFocus = true;
            T.save(); T.closeModal();
            if (location.hash === '#/cobros') T.refresh(); else T.go('#/cobros');
          },
        },
      });
    },
  },
};

/* ---------- UI-17 Incidencias ---------- */
T.INC_TYPES = { ENTREGA: 'Entrega', COBRO: 'Cobro', DATOS: 'Datos del cliente', FACTURACION: 'Facturación', OTRA: 'Otra' };
T.incidentModal = (pre = {}) => {
  const clients = T.visibleClients();
  T.modal({
    title: 'Nueva incidencia',
    body: `<div class="formgrid">
      ${T.field({ label: 'Tipo', name: 'tipo', type: 'select', value: pre.tipo || 'COBRO', options: Object.entries(T.INC_TYPES) })}
      ${T.field({ label: 'Prioridad', name: 'prioridad', type: 'select', value: 'MEDIA', options: [['BAJA', 'Baja'], ['MEDIA', 'Media'], ['ALTA', 'Alta']] })}
      ${T.field({ label: 'Cliente', name: 'clientId', type: 'select', req: true, value: pre.clientId || '', options: [['', 'Elegir…'], ...clients.map((c) => [c.id, c.comercial])], on: 'cli' })}
      <div id="inc-inv">${T.incInvField(pre.clientId, pre.invoiceId)}</div>
      ${T.field({ label: 'Responsable', name: 'responsable', type: 'select', value: pre.clientId ? T.client(pre.clientId).responsable : T.me().id, options: T.activeUsers().map((u) => [u.id, u.name]) })}
      </div>
      ${T.field({ label: 'Título', name: 'titulo', req: true })}
      ${T.field({ label: 'Descripción', name: 'detalle', type: 'textarea' })}`,
    foot: '<button class="btn" data-act="close">Cancelar</button><button class="btn p" data-act="ok">Crear incidencia</button>',
    acts: {
      cli(el) { el.closest('.modal').querySelector('#inc-inv').innerHTML = T.incInvField(el.value); const c = T.client(el.value); if (c) el.closest('.modal').querySelector('[name=responsable]').value = c.responsable; },
      ok(b) {
        const m = b.closest('.modal');
        T.clearErrors(m);
        const d = T.formData(m);
        if (!d.clientId || !T.canSeeClient(T.client(d.clientId))) return T.fieldError(m.querySelector('[name=clientId]'), 'Elige uno de tus clientes.');
        if (!d.titulo.trim()) return T.fieldError(m.querySelector('[name=titulo]'), 'Escribe un título.');
        const id = T.createIncident({ tipo: d.tipo, prioridad: d.prioridad, clientId: d.clientId, invoiceId: d.invoiceId || null, responsable: d.responsable, titulo: d.titulo.trim(), detalle: d.detalle.trim() });
        T.save(); T.closeModal(); T.go('#/incidencias/' + id); T.toast('Incidencia ' + id + ' creada.');
      },
    },
  });
};
T.incInvField = (cid, sel) => T.field({ label: 'Factura (opcional)', name: 'invoiceId', type: 'select', value: sel || '', options: [['', 'Ninguna'], ...(cid ? T.db.invoices.filter((i) => i.clientId === cid && i.numero).map((i) => [i.id, i.numero + ' · ' + T.money(T.totals(i).total)]) : [])] });

T.views.incidents = {
  menu: 'incidents',
  render(p) {
    const st = (T.ui.incf = T.ui.incf || { estado: 'ABIERTAS', mias: !T.isAdmin() });
    const me = T.me();
    const inc = p.id && T.incident(p.id);
    if (p.id && !inc) return T.empty('Incidencia no encontrada', '', '<a class="btn" href="#/incidencias">Volver</a>');
    if (inc && !T.canSeeIncident(inc)) return T.empty('Sin permiso', 'La incidencia es de un cliente que no está asignado a ti.', '<a class="btn" href="#/incidencias">Volver</a>');
    const list = T.db.incidents.filter((i) => T.canSeeIncident(i))
      .filter((i) => (st.estado === 'ABIERTAS' ? ['ABIERTA', 'EN_CURSO'].includes(i.estado) : st.estado ? i.estado === st.estado : true))
      .filter((i) => !st.mias || i.responsable === me.id);
    if (inc && !list.find((x) => x.id === inc.id)) list.unshift(inc);
    return `${T.head('Incidencias', '<button class="btn p" data-act="new">Nueva incidencia</button>')}
      <div class="toolbar">${T.field({ label: 'Estado', name: 'estado', type: 'select', value: st.estado, options: [['ABIERTAS', 'Abiertas y en curso'], ['', 'Todas'], ['RESUELTA', 'Resueltas'], ['CERRADA', 'Cerradas']], on: 'f' }).replace('class="f "', 'class="f" style="margin:0;min-width:220px"')}
        <label class="check"><input type="checkbox" class="sw" role="switch" data-change="f" name="mias" ${st.mias ? 'checked' : ''}> Solo las mías</label></div>
      <div class="${inc ? 'split' : ''}">
        <section class="card">${T.table([{ h: 'Nº' }, { h: 'Tipo' }, { h: 'Cliente' }, { h: 'Título' }, { h: 'Prioridad' }, { h: 'Estado' }],
          list.map((i) => `<tr class="${inc && inc.id === i.id ? 'sel' : ''}"><td><a class="nowrap" href="#/incidencias/${i.id}" ${inc && inc.id === i.id ? 'aria-current="true"' : ''}>${i.id}</a></td><td>${T.INC_TYPES[i.tipo]}</td><td>${T.esc(T.cname(i.clientId))}</td><td>${T.esc(i.titulo)}</td><td>${T.badge(i.prioridad)}</td><td>${T.badge(i.estado)}</td></tr>`), 'No hay incidencias con este filtro.')}</section>
        ${inc ? T.views.incidents.detail(inc) : ''}
      </div>`;
  },
  detail(i) {
    const inv = i.invoiceId && T.inv(i.invoiceId);
    const c = T.client(i.clientId);
    const open = ['ABIERTA', 'EN_CURSO'].includes(i.estado);
    const comm = inv && i.commId && inv.comms.find((x) => x.id === i.commId);
    const fmt = (t) => T.esc(t).replace(/@([A-ZÁÉÍÓÚ][\wáéíóúñ]+ [A-ZÁÉÍÓÚ][\wáéíóúñ]+)/g, '<span class="mention">@$1</span>');
    const bill = T.billingContact(c);
    return `<section class="card" id="incd" aria-labelledby="incd-h"><div class="card-h"><h2 id="incd-h" tabindex="-1">${i.id} · ${T.esc(i.titulo)}</h2><div class="r">${T.badge(i.estado)}</div></div>
      <p class="small">${T.clientLink(c.id)}${inv ? ' · Factura ' + T.invLink(inv) : ''} · creada ${T.dmyHm(i.creada)}</p>
      ${i.detalle ? '<p>' + T.esc(i.detalle) + '</p>' : ''}
      <div class="grid3">
        ${T.field({ label: 'Responsable', name: 'responsable', type: 'select', value: i.responsable, options: T.activeUsers().map((u) => [u.id, u.name]), on: 'upd', dis: !open })}
        ${T.field({ label: 'Prioridad', name: 'prioridad', type: 'select', value: i.prioridad, options: [['BAJA', 'Baja'], ['MEDIA', 'Media'], ['ALTA', 'Alta']], on: 'upd', dis: !open })}
        ${T.field({ label: 'Estado', name: 'estado', type: 'select', value: i.estado, options: [['ABIERTA', 'Abierta'], ['EN_CURSO', 'En curso'], ['RESUELTA', 'Resuelta'], ['CERRADA', 'Cerrada']], on: 'upd' })}
      </div>
      ${i.tipo === 'ENTREGA' && open && inv ? `<div class="subcard"><h3>Corregir el destinatario</h3>
        <p class="small">${comm ? 'Comunicación: ' + T.TPL_LABEL[comm.tipo] + ' del ' + T.dmy(comm.fecha) + ' a ' + T.esc(comm.destinatario) + '.' : ''} Contacto de facturación actual: ${bill ? T.esc(bill.nombre) + ' &lt;' + T.esc(bill.correo) + '&gt;' : 'ninguno'}.</p>
        <div class="formgrid">${T.field({ label: 'Contacto', name: 'ct', type: 'select', value: bill ? bill.id : '', options: c.contacts.filter((x) => x.activo).map((x) => [x.id, x.nombre + (x.rebota ? ' (rebota)' : '')]), on: 'ctSel' })}
        ${T.field({ label: 'Correo', name: 'correo', type: 'email', value: bill ? bill.correo : '' })}</div>
        <div class="btnbar"><button class="btn p" data-act="fixResend">Guardar correo y reenviar</button><button class="btn" data-act="closeNo">Cerrar sin reenviar</button></div></div>` : ''}
      <h3 class="mt">Comentarios internos <span class="small">(nunca se envían al cliente, BR-20)</span></h3>
      <div>${i.comentarios.map((x) => '<div class="comment"><span class="av sm" aria-hidden="true">' + T.initials(T.uname(x.autor)) + '</span><div><span class="who">' + T.esc(T.uname(x.autor)) + '</span><span class="when">' + T.dmHm(x.fecha) + '</span><div>' + fmt(x.texto) + '</div>' + (x.adjunto ? '<div class="small">📎 ' + (x.adjunto.data ? '<a href="' + x.adjunto.data + '" download="' + T.esc(x.adjunto.nombre) + '">' + T.esc(x.adjunto.nombre) + '</a>' : T.esc(x.adjunto.nombre)) + ' · ' + Math.ceil(x.adjunto.size / 1024) + ' KB</div>' : '') + '</div></div>').join('') || '<p class="muted">Sin comentarios.</p>'}</div>
      ${T.field({ label: 'Nuevo comentario', name: 'comment', type: 'textarea', ph: 'Escribe @ y el nombre para mencionar (por ejemplo, @Marta Gil)', hint: 'Usuarios: ' + T.activeUsers().map((u) => '@' + u.name).join(', ') })}
      <div class="f"><label for="inc-file">Adjuntar archivo (opcional, máx. 300 KB)</label><input type="file" id="inc-file" data-change="file"><div class="hint" id="inc-file-h"></div></div>
      <div class="btnbar end"><button class="btn p" data-act="publish">Publicar comentario</button></div>
    </section>`;
  },
  mount(root) {
    const d = root.querySelector('#incd');
    if (d && window.innerWidth < 1180 && T.current.params.id) d.scrollIntoView({ block: 'start' });
  },
  acts: {
    f(el) { T.ui.incf[el.name] = el.type === 'checkbox' ? el.checked : el.value; T.refresh(); },
    new() { T.incidentModal(); },
    upd(el) {
      const i = T.incident(T.current.params.id);
      const prev = i[el.name];
      if (prev === el.value) return;
      if (el.name === 'estado' && el.value === 'CERRADA') {
        el.value = prev;
        return T.confirm({ title: 'Cerrar incidencia', text: 'Indica por qué se cierra.', reason: 'Motivo', ok: 'Cerrar incidencia', onOk: (motivo) => {
          i.estado = 'CERRADA'; i.comentarios.push({ autor: T.me().id, fecha: T.now(), texto: 'Cerrada: ' + motivo });
          T.audit('Cerrar incidencia', 'Incidencia ' + i.id, motivo, [{ campo: 'estado', antes: prev, despues: 'CERRADA' }]);
          T.save(); T.refresh();
        } });
      }
      i[el.name] = el.value;
      const lbl = el.name === 'responsable' ? (x) => T.uname(x) : (x) => x;
      i.comentarios.push({ autor: T.me().id, fecha: T.now(), texto: 'Cambio de ' + el.name + ': ' + lbl(prev) + ' → ' + lbl(el.value) });
      if (el.name === 'responsable' && el.value !== T.me().id) T.notify([el.value], T.me().name + ' te ha asignado ' + i.id + ': ' + i.titulo, '#/incidencias/' + i.id, 'INCIDENCIA');
      T.audit('Modificar incidencia', 'Incidencia ' + i.id, '', [{ campo: el.name, antes: lbl(prev), despues: lbl(el.value) }]);
      T.save(); T.refresh();
    },
    ctSel(el) {
      const i = T.incident(T.current.params.id);
      const ct = T.client(i.clientId).contacts.find((x) => x.id === el.value);
      const mail = el.closest('.subcard').querySelector('[name=correo]');
      if (ct && mail) mail.value = ct.correo;
    },
    fixResend(el) {
      const i = T.incident(T.current.params.id);
      const box = el.closest('.subcard');
      T.clearErrors(box);
      const ctId = box.querySelector('[name=ct]').value;
      const mailI = box.querySelector('[name=correo]');
      const mail = mailI.value.trim();
      if (!T.isEmail(mail)) return T.fieldError(mailI, 'Formato de correo no válido.');
      const c = T.client(i.clientId);
      const ct = c.contacts.find((x) => x.id === ctId);
      if (ct.correo === mail && ct.rebota) return T.fieldError(mailI, 'Este correo ya ha rebotado. Escribe otro.');
      const bill = T.billingContact(c);
      const changesBilling = !ct.tipos.includes('FACTURACION');
      const changesMail = ct.correo !== mail;
      const doIt = () => {
        const prev = ct.correo;
        if (changesMail) { ct.correo = mail; ct.rebota = false; }
        if (changesBilling) { c.contacts.forEach((x) => { if (x !== ct) x.tipos = x.tipos.filter((t) => t !== 'FACTURACION'); }); ct.tipos.unshift('FACTURACION'); }
        const inv = T.inv(i.invoiceId);
        const comm = (i.commId && inv.comms.find((x) => x.id === i.commId)) || inv.comms.filter((x) => x.resultado !== 'ENTREGADA' && !x.resuelta).pop();
        if (!comm) return T.toast('No se encuentra la comunicación que rebotó.', 'err');
        const n = T.resendComm(inv, comm, ct);
        if (n.resultado === 'ENTREGADA') {
          if (i.estado !== 'RESUELTA') { i.estado = 'RESUELTA'; i.comentarios.push({ autor: T.me().id, fecha: T.now(), texto: 'Comunicación reenviada a ' + mail + '.' }); }
          if (changesMail || changesBilling) T.timeline(c.id, 'Contacto de facturación: ' + ct.nombre + ' <' + mail + '>');
          T.audit('Corregir destinatario', 'Incidencia ' + i.id, '', [...(changesMail ? [{ campo: 'correo', antes: prev, despues: mail }] : []), { campo: 'estado', antes: 'ABIERTA', despues: 'RESUELTA' }]);
          T.toast('Comunicación reenviada a ' + mail + '. Incidencia resuelta.');
        } else T.toast('El reenvío ha vuelto a fallar.', 'err');
        T.save(); T.refresh();
      };
      if (changesBilling || changesMail) {
        T.confirm({ title: 'Cambiar el contacto de facturación', text: (changesBilling ? '<b>' + T.esc(ct.nombre) + '</b> pasará a recibir las próximas facturas en <b>' + T.esc(mail) + '</b>' + (bill ? ' en lugar de ' + T.esc(bill.nombre) : '') + '.' : 'Se cambiará el correo de ' + T.esc(ct.nombre) + ' a <b>' + T.esc(mail) + '</b>.') + ' Después se reenviará la comunicación.', ok: 'Guardar y reenviar', onOk: doIt });
      } else doIt();
    },
    closeNo() {
      const i = T.incident(T.current.params.id);
      T.confirm({ title: 'Cerrar sin reenviar', text: 'La comunicación no se volverá a enviar.', reason: 'Motivo', ok: 'Cerrar incidencia', onOk: (motivo) => {
        const prev = i.estado;
        i.estado = 'CERRADA';
        i.comentarios.push({ autor: T.me().id, fecha: T.now(), texto: 'Cerrada sin reenviar: ' + motivo });
        T.audit('Cerrar incidencia', 'Incidencia ' + i.id, motivo, [{ campo: 'estado', antes: prev, despues: 'CERRADA' }]);
        T.save(); T.refresh();
      } });
    },
    file(el) {
      const f = el.files[0];
      const h = document.getElementById('inc-file-h');
      T.ui.incFile = null;
      if (!f) { h.textContent = ''; return; }
      if (f.size > 300 * 1024) { h.textContent = ''; el.value = ''; return T.fieldError(el, 'El archivo supera 300 KB.'); }
      const r = new FileReader();
      r.onload = () => { T.ui.incFile = { nombre: f.name, size: f.size, data: String(r.result) }; h.textContent = 'Se adjuntará ' + f.name + '.'; };
      r.readAsDataURL(f);
    },
    publish(el) {
      const i = T.incident(T.current.params.id);
      const ta = el.closest('.card').querySelector('[name=comment]');
      const txt = ta.value.trim();
      if (!txt && !T.ui.incFile) return T.fieldError(ta, 'Escribe el comentario o adjunta un archivo.');
      i.comentarios.push({ autor: T.me().id, fecha: T.now(), texto: txt || '(archivo adjunto)', adjunto: T.ui.incFile || undefined });
      T.ui.incFile = null;
      const mentioned = T.activeUsers().filter((u) => txt.includes('@' + u.name) && u.id !== T.me().id);
      T.notify(mentioned.map((u) => u.id), T.me().name + ' te ha mencionado en ' + i.id, '#/incidencias/' + i.id, 'MENCION');
      T.save(); T.refresh();
      T.toast('Comentario publicado' + (mentioned.length ? ' y avisado a ' + mentioned.map((u) => u.name).join(', ') : '') + '.');
    },
  },
};

T.route('#/cobros', 'payments');
T.route('#/cobros/:tab', 'payments');
T.route('#/incidencias', 'incidents');
T.route('#/incidencias/:id', 'incidents');
