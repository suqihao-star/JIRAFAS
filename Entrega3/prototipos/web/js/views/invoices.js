/* UI-11 Facturas · UI-12 Borrador · UI-13 Vista previa y emisión · UI-14 Detalle · UI-15 Operación excepcional */
'use strict';

/* Nuevo borrador: primero se elige el cliente */
T.newDraft = (clientId) => {
  const create = (cid) => {
    const c = T.client(cid);
    if (!T.canSeeClient(c)) return T.toast('No tienes asignado ese cliente.', 'err');
    const inv = {
      id: T.uid('i'), numero: null, serie: T.serieFor('ORDINARIA'), clientId: c.id, tipo: 'PUNTUAL', estado: 'BORRADOR', emision: null, vencimiento: null,
      dias: c.condiciones, lines: [{ concepto: '', cantidad: 1, precio: 0, descuento: 0, iva: T.db.config.impuestos[0] }], pagado: 0, comms: [],
      history: [{ fecha: T.TODAY, texto: 'Borrador creado por ' + T.me().name }], recordatorios: { suspendidos: false }, creadoPor: T.me().id,
    };
    T.db.invoices.push(inv);
    T.save();
    T.go('#/facturas/' + inv.id + '/borrador');
  };
  if (clientId) return create(clientId);
  const clients = T.visibleClients().filter((c) => c.estado !== 'BAJA');
  const list = (q) => clients.filter((c) => !q || (T.norm(c.comercial) + ' ' + T.norm(c.nif)).includes(T.norm(q))).slice(0, 30)
    .map((c) => `<button type="button" class="pick" data-act="pick" data-id="${c.id}"><b>${T.esc(c.comercial)}</b><small>${T.esc(c.nif || 'sin NIF')}${T.fiscalOk(c) ? '' : ' · datos fiscales incompletos'}</small>${T.icon('chevron')}</button>`).join('') || '<p class="muted">Sin resultados.</p>';
  T.modal({
    title: 'Nuevo borrador',
    body: T.field({ label: 'Cliente', name: 'q', type: 'search', ph: 'Busca por nombre o NIF', on: 'filter' }) + '<div class="picklist" id="picklist" role="group" aria-label="Clientes">' + list('') + '</div>',
    foot: '<button class="btn" data-act="close">Cancelar</button>',
    acts: {
      filter(el) { document.getElementById('picklist').innerHTML = list(el.value); },
      pick(el) { T.closeModal(); create(el.dataset.id); },
    },
  });
};

/* ---------- UI-11 Listado ---------- */
const invDefault = () => ({ q: '', estado: '', cliente: '', desde: '2026-11-01', hasta: T.TODAY, tipo: '' });
T.views.invoices = {
  menu: 'invoices',
  st() { return (T.ui.inv = T.ui.inv || { f: invDefault(), saved: '' }); },
  list() {
    const f = this.st().f;
    return T.visibleInvoices().filter((i) => {
      const s = T.invState(i);
      if (f.q) { const n = T.norm(f.q); if (!(T.norm(i.numero || '') + ' ' + T.norm(T.cname(i.clientId))).includes(n)) return false; }
      if (f.estado === 'PENDIENTE') { if (!(T.pending(i) > 0)) return false; }
      else if (f.estado && s !== f.estado) return false;
      if (f.cliente && i.clientId !== f.cliente) return false;
      if (f.tipo && i.tipo !== f.tipo) return false;
      if (i.emision && f.desde && i.emision < f.desde) return false;
      if (i.emision && f.hasta && i.emision > f.hasta) return false;
      return true;
    }).sort((a, b) => (b.emision || '9999').localeCompare(a.emision || '9999') || (b.numero || '').localeCompare(a.numero || ''));
  },
  render() {
    const st = this.st();
    const f = st.f;
    const states = ['BORRADOR', 'RETENIDA', 'APROBADA', 'ENVIADA', 'VENCIDA', 'PARCIALMENTE_CONCILIADA', 'PAGADA', 'RECTIFICATIVA', 'ANULADA', 'INCOBRABLE'];
    const saved = (T.db.savedInvFilters = T.db.savedInvFilters || {})[T.me().id] || [];
    return `${T.head('Facturas', '<button class="btn" data-act="exportCsv">Exportar CSV</button><button class="btn p" data-act="newDraft">Nuevo borrador</button>')}
      <section class="card filters-card">
        ${T.field({ label: 'Buscar', name: 'q', type: 'search', value: f.q, ph: 'Nº de factura o cliente', on: 'filter', cls: 'fq' })}
        <details class="more-filters" ${window.innerWidth > 700 ? 'open' : ''}><summary>Filtros</summary>
        <div class="filters f5">
          ${T.field({ label: 'Estado', name: 'estado', type: 'select', value: f.estado, options: [['', 'Todos'], ['PENDIENTE', 'Con importe pendiente'], ...states.map((s) => [s, (T.LABEL[s] || s.replace(/_/g, ' ')).toLowerCase().replace(/^./, (x) => x.toUpperCase())])], on: 'filter' })}
          ${T.field({ label: 'Cliente', name: 'cliente', type: 'select', value: f.cliente, options: [['', 'Todos'], ...T.visibleClients().map((c) => [c.id, c.comercial])], on: 'filter' })}
          ${T.field({ label: 'Emitida desde', name: 'desde', type: 'date', value: f.desde, on: 'filter' })}
          ${T.field({ label: 'Emitida hasta', name: 'hasta', type: 'date', value: f.hasta, on: 'filter' })}
          ${T.field({ label: 'Tipo', name: 'tipo', type: 'select', value: f.tipo, options: [['', 'Todos'], ['RECURRENTE', 'Recurrente'], ['PUNTUAL', 'Puntual'], ['RECTIFICATIVA', 'Rectificativa']], on: 'filter' })}
        </div>
        <div class="row mt">${saved.length ? T.field({ label: '<span class="sr">Filtros guardados</span>', name: 'saved', type: 'select', value: st.saved, options: [['', 'Filtros guardados…'], ...saved.map((s) => s.nombre)], on: 'loadSaved' }).replace('class="f "', 'class="f" style="margin:0;min-width:200px"') : ''}
          <button class="btn sm l" data-act="saveFilter">Guardar filtro</button><button class="btn sm l" data-act="clear">Limpiar filtros</button>
          <span class="small">Los borradores y las facturas sin emitir se muestran siempre, porque aún no tienen fecha de emisión.</span></div>
        </details>
      </section>
      <div id="results">${this.results()}</div>`;
  },
  results() {
    const list = this.list();
    const tot = list.reduce((s, i) => s + (i.numero ? T.totals(i).total : 0), 0);
    const pend = list.reduce((s, i) => s + T.pending(i), 0);
    return `<section class="card">
        ${T.table([{ h: 'Nº' }, { h: 'Cliente' }, { h: 'Emisión' }, { h: 'Vencimiento' }, { h: 'Total', r: 1 }, { h: 'Pendiente', r: 1 }, { h: 'Estado' }, { h: 'PDF' }],
          list.map((i) => {
            const s = T.invState(i);
            const flags = [];
            if (s === 'PARCIALMENTE_CONCILIADA' && T.isOverdue(i)) flags.push('<span class="badge e">vencida</span>');
            const bounced = i.comms.filter((c) => c.resultado !== 'ENTREGADA' && !c.resuelta);
            if (bounced.length) flags.push('<span class="badge w">' + T.TPL_LABEL[bounced[bounced.length - 1].tipo].toLowerCase() + ' rebotado</span>');
            if (T.credit(i) > 0) flags.push('<span class="badge ok">saldo a favor</span>');
            if (s === 'BORRADOR' && T.retentionReasons(i).length) flags.push('<span class="badge w">se retendrá</span>');
            if (i.migrada) flags.push('<span class="badge">migrada</span>');
            return `<tr><td><a class="inv nowrap" href="${T.invHref(i)}">${T.esc(T.invLabel(i))}</a></td><td>${T.esc(T.cname(i.clientId))}</td><td>${T.dm(i.emision)}</td><td>${T.dm(i.vencimiento)}</td>
              <td class="r">${T.money(T.totals(i).total)}</td><td class="r">${i.numero ? T.money(T.pending(i)) : ''}</td><td>${T.badge(s)} ${flags.join(' ')}</td>
              <td>${i.numero ? '<button class="iconbtn sm" data-act="pdf" data-id="' + i.id + '" aria-label="Ver e imprimir el PDF de ' + i.numero + '" title="PDF">' + T.icon('download') + '</button>' : ''}</td></tr>`;
          }), 'No hay facturas con estos filtros. <button class="btn sm l" data-act="clear">Limpiar filtros</button>')}
        <p class="small" role="status">${list.length} resultados · total emitido ${T.money(tot)} EUR · pendiente ${T.money(pend)} EUR${T.isAdmin() ? '' : ' · solo ves las facturas de tus clientes asignados'}</p>
      </section>`;
  },
  update() { const box = document.getElementById('results'); if (!box) return; box.innerHTML = this.results(); T.enhance(box); },
  acts: {
    filter(el) {
      const st = T.views.invoices.st();
      st.f[el.name] = el.value;
      st.saved = '';
      if (el.name === 'q') T.timer('invQ', () => T.views.invoices.update(), 180);
      else T.views.invoices.update();
    },
    clear() { const st = T.views.invoices.st(); st.f = invDefault(); st.saved = ''; T.refresh(); },
    loadSaved(el) {
      const s = ((T.db.savedInvFilters || {})[T.me().id] || []).find((x) => x.nombre === el.value);
      if (s) { const st = T.views.invoices.st(); st.f = { ...invDefault(), ...s.f }; st.saved = s.nombre; T.refresh(); }
    },
    saveFilter() {
      T.modal({
        title: 'Guardar filtro de facturas',
        body: T.field({ label: 'Nombre del filtro', name: 'n', req: true, ph: 'Por ejemplo, Vencidas de noviembre' }),
        foot: '<button class="btn" data-act="close">Cancelar</button><button class="btn p" data-act="ok">Guardar filtro</button>',
        acts: { ok(b) {
          const i = b.closest('.modal').querySelector('[name=n]');
          if (!i.value.trim()) return T.fieldError(i, 'Escribe un nombre.');
          const all = (T.db.savedInvFilters = T.db.savedInvFilters || {});
          const l = (all[T.me().id] = all[T.me().id] || []);
          const st = T.views.invoices.st();
          const ex = l.find((x) => x.nombre === i.value.trim());
          if (ex) ex.f = { ...st.f }; else l.push({ nombre: i.value.trim(), f: { ...st.f } });
          st.saved = i.value.trim();
          T.save(); T.closeModal(); T.refresh(); T.toast('Filtro guardado.');
        } },
      });
    },
    pdf(el) { T.printInvoice(T.inv(el.dataset.id)); },
    newDraft() { T.newDraft(); },
    exportCsv() {
      const rows = T.views.invoices.list();
      T.download('facturas_' + T.TODAY + '.csv', T.csv([['Numero', 'Cliente', 'Emision', 'Vencimiento', 'Base', 'Impuestos', 'Total', 'Pendiente', 'Estado', 'Moneda'],
        ...rows.map((i) => { const t = T.totals(i); return [i.numero || '', T.cname(i.clientId), T.dmy(i.emision), T.dmy(i.vencimiento), T.money(t.base), T.money(t.tax), T.money(t.total), T.money(T.pending(i)), T.invState(i), T.invCurrency(i)]; })]), 'text/csv;charset=utf-8');
    },
  },
};
T.invHref = (i) => (i.numero ? '#/facturas/' + i.id : i.estado === 'BORRADOR' ? '#/facturas/' + i.id + '/borrador' : '#/facturas/' + i.id + '/emitir');

// Comprueba existencia y cartera antes de mostrar o modificar una factura.
const guardInv = (id) => {
  const inv = T.inv(id);
  if (!inv) return { html: T.empty('Factura no encontrada', 'Puede que se haya eliminado.', '<a class="btn" href="#/facturas">Volver a Facturas</a>') };
  if (!T.canSeeInv(inv)) return { html: T.empty('Sin permiso', 'La factura es de un cliente que no está asignado a ti.', '<a class="btn" href="#/facturas">Volver a Facturas</a>') };
  return { inv };
};

/* ---------- UI-12 Borrador (se guarda automáticamente) ---------- */
T.views.draft = {
  menu: 'invoices',
  render(p) {
    const g = guardInv(p.id);
    if (!g.inv) return g.html;
    const inv = g.inv;
    if (inv.numero) { setTimeout(() => location.replace('#/facturas/' + inv.id)); return ''; }
    const editable = inv.estado === 'BORRADOR';
    const c = T.client(inv.clientId);
    const t = T.totals(inv);
    const taxes = [...T.db.config.impuestos, 0];
    const raw = (T.ui.draftRaw = T.ui.draftRaw && T.ui.draftRaw.id === inv.id ? T.ui.draftRaw : { id: inv.id, v: {} });
    const val = (i, k, def) => (raw.v[i + ':' + k] !== undefined ? raw.v[i + ':' + k] : def);
    return `${T.head('Borrador de factura puntual', (editable ? '<button class="btn d" data-act="del">Eliminar borrador</button>' : '') + '<button class="btn p" data-act="preview">' + (editable ? 'Revisar factura' : inv.estado === 'APROBADA' ? 'Revisar y emitir' : 'Ver vista previa') + '</button>',
      '<a href="#/facturas">Facturas</a> / Borrador', T.badge(inv.estado) + ' <span>' + T.esc(c.comercial) + '</span>' + (inv.estado === 'RETENIDA' ? ' <span>Pendiente de aprobación: no se puede modificar.</span>' : inv.estado === 'APROBADA' ? ' <span>Aprobada: lista para emitir.</span>' : ' <span class="small" id="autosave" role="status">Los cambios se guardan automáticamente.</span>'))}
      <form id="dform" novalidate>
      <section class="card"><div class="grid4">
        <div class="f"><span class="lbl">Cliente</span><div class="ro"><a href="#/clientes/${c.id}">${T.esc(c.comercial)}</a></div></div>
        ${T.field({ label: 'Serie', name: 'serie', value: (inv.serie || T.serieFor('ORDINARIA')) + ' (automática)', dis: true })}
        ${T.field({ label: 'Moneda', name: 'moneda', value: c.moneda, dis: true, hint: 'Del cliente' })}
        ${T.field({ label: 'Vencimiento (días)', name: 'dias', type: 'number', value: inv.dias ?? c.condiciones, dis: !editable, hint: 'Habitual: ' + c.condiciones + ' días', on: 'dias', attrs: ' min="0" max="180" step="1" inputmode="numeric"' })}
      </div><p class="small">Número: se asignará al emitir.</p></section>
      <section class="card"><h2>Líneas</h2>
        <div class="tw lines"><table><thead><tr><th scope="col">Concepto</th><th scope="col" style="width:90px">Cantidad</th><th scope="col" style="width:130px">Precio unitario</th><th scope="col" style="width:100px">Descuento %</th><th scope="col" style="width:120px">Impuesto</th><th scope="col" class="r" style="width:120px">Importe</th><th scope="col" style="width:44px"><span class="sr">Quitar</span></th></tr></thead><tbody>
        ${inv.lines.map((l, i) => {
          const bad = T.lineErrors(l);
          const cell = (k, v, extra = '') => `<input type="text" data-input="line" data-i="${i}" data-k="${k}" value="${T.esc(val(i, k, v))}" aria-label="${{ concepto: 'Concepto', cantidad: 'Cantidad', precio: 'Precio unitario', descuento: 'Descuento' }[k]} de la línea ${i + 1}" ${editable ? '' : 'disabled'} ${raw.v[i + ':' + k] !== undefined && bad.includes(k) ? 'aria-invalid="true" class="is-err"' : ''}${extra}>`;
          return `<tr>
          <td>${cell('concepto', l.concepto)}</td>
          <td>${cell('cantidad', String(l.cantidad).replace('.', ','), ' inputmode="decimal"')}</td>
          <td>${cell('precio', T.money(l.precio), ' inputmode="decimal"')}</td>
          <td>${cell('descuento', String(l.descuento || 0).replace('.', ','), ' inputmode="decimal"')}</td>
          <td><select data-change="line" data-i="${i}" data-k="iva" aria-label="Impuesto de la línea ${i + 1}" ${editable ? '' : 'disabled'}>${taxes.map((x) => '<option value="' + x + '"' + (Number(l.iva) === x ? ' selected' : '') + '>' + (x ? 'IVA ' + x + ' %' : 'Exento') + '</option>').join('')}</select></td>
          <td class="r" id="lt-${i}">${bad.length ? '—' : T.money(T.lineBase(l))}</td>
          <td>${editable && inv.lines.length > 1 ? '<button type="button" class="iconbtn sm" data-act="rmLine" data-i="' + i + '" aria-label="Quitar la línea ' + (i + 1) + '">' + T.icon('close') + '</button>' : ''}</td></tr>`;
        }).join('')}
        </tbody></table></div>
        <div id="line-errs" class="msg" aria-live="polite">${T.views.draft.errText(inv)}</div>
        ${editable ? '<button type="button" class="btn sm l mt" data-act="addLine">+ Añadir línea</button>' : ''}
      </section>
      <div class="grid2">
        <section class="card" id="ret">${T.views.draft.retHtml(inv)}</section>
        <section class="card"><h2>Totales</h2><dl class="dl keep2" id="tots">${T.views.draft.totHtml(t)}</dl></section>
      </div>
      </form>`;
  },
  errText(inv) {
    const raw = T.ui.draftRaw || { v: {} };
    const out = [];
    inv.lines.forEach((l, i) => {
      const e = T.lineErrors(l).filter((k) => raw.v[i + ':' + k] !== undefined || (k === 'concepto' && raw.touched));
      const msgs = { concepto: 'escribe un concepto', cantidad: 'cantidad entre 0 y 1.000.000', precio: 'precio en formato 1.250,00', descuento: 'descuento entre 0 y 100' };
      if (e.length) out.push('Línea ' + (i + 1) + ': ' + e.map((k) => msgs[k]).join(', ') + '.');
    });
    return out.join(' ');
  },
  retHtml(inv) {
    if (inv.estado === 'APROBADA') return '<h2>Aprobación</h2><div class="alert ok"><div>Aprobada. Al emitir no se volverá a retener.</div></div>';
    if (inv.estado === 'RETENIDA') return '<h2>Aprobación</h2><div class="alert w"><div>Retenida a la espera de un Administrador (CU-13).</div></div>';
    const ret = T.retentionReasons(inv);
    return '<h2>Aprobación</h2>' + (ret.length
      ? '<div class="alert w"><div>Esta factura quedará <b>retenida para aprobación</b> al emitirla: ' + ret.join(' y ') + ' (FR-13).</div></div>'
      : '<div class="alert ok"><div>No requiere aprobación: se emitirá directamente.</div></div>');
  },
  totHtml(t) {
    return '<dt>Base imponible</dt><dd class="r">' + T.money(t.base) + '</dd>' + Object.entries(t.byTax).filter(([k]) => Number(k)).map(([k, v]) => '<dt>IVA ' + k + ' %</dt><dd class="r">' + T.money(v) + '</dd>').join('') + '<dt><b>Total</b></dt><dd class="r"><b>' + T.money(t.total) + ' EUR</b></dd>';
  },
  live(inv) {
    inv.lines.forEach((l, i) => { const e = document.getElementById('lt-' + i); if (e) e.textContent = T.lineErrors(l).length ? '—' : T.money(T.lineBase(l)); });
    document.getElementById('tots').innerHTML = T.views.draft.totHtml(T.totals(inv));
    document.getElementById('ret').innerHTML = T.views.draft.retHtml(inv);
    document.getElementById('line-errs').textContent = T.views.draft.errText(inv);
    T.timer('autosave', () => { T.save(); const a = document.getElementById('autosave'); if (a) a.textContent = 'Guardado automáticamente a las ' + T.now().slice(11, 16) + '.'; }, 500);
  },
  acts: {
    dias(el) {
      const inv = T.inv(T.current.params.id);
      const v = el.value === '' ? null : Number(el.value);
      T.clearErrors(el.closest('.f'));
      if (v !== null && !(Number.isInteger(v) && v >= 0 && v <= 180)) { T.fieldError(el, 'Número entero de 0 a 180 días.'); el.focus(); return; }
      inv.dias = v;
      T.views.draft.live(inv);
    },
    line(el) {
      const inv = T.inv(T.current.params.id);
      if (inv.estado !== 'BORRADOR') return;
      const i = Number(el.dataset.i), k = el.dataset.k;
      const l = inv.lines[i];
      const raw = T.ui.draftRaw;
      if (k === 'concepto') l.concepto = el.value;
      else if (k === 'iva') l.iva = Number(el.value);
      else { raw.v[i + ':' + k] = el.value; l[k] = T.num(el.value); }
      const bad = T.lineErrors(l).includes(k);
      el.toggleAttribute('aria-invalid', bad && k !== 'iva');
      el.classList.toggle('is-err', bad && k !== 'iva');
      T.views.draft.live(inv);
    },
    addLine() {
      const inv = T.inv(T.current.params.id);
      inv.lines.push({ concepto: '', cantidad: 1, precio: 0, descuento: 0, iva: T.db.config.impuestos[0] });
      T.save(); T.refresh();
      const ins = document.querySelectorAll('[data-k=concepto]'); ins[ins.length - 1].focus();
    },
    rmLine(el) { const inv = T.inv(T.current.params.id); inv.lines.splice(Number(el.dataset.i), 1); T.ui.draftRaw = null; T.save(); T.refresh(); },
    del() {
      const inv = T.inv(T.current.params.id);
      const ref = T.db.approvals.find((a) => a.payload && a.payload.invId === inv.id);
      T.confirm({ title: 'Eliminar borrador', text: 'El borrador no tiene número asignado, así que se elimina por completo.' + (ref ? ' La solicitud de aprobación asociada conserva una copia para el historial.' : ''), ok: 'Eliminar borrador', danger: true, onOk: () => {
        T.db.invoices = T.db.invoices.filter((x) => x.id !== inv.id);
        T.audit('Eliminar borrador', 'Factura (borrador)', T.cname(inv.clientId) + ' · ' + T.money(T.totals(inv).total) + ' EUR', []);
        T.save(); T.go('#/facturas'); T.toast('Borrador eliminado.');
      } });
    },
    preview() {
      const inv = T.inv(T.current.params.id);
      T.ui.draftRaw = T.ui.draftRaw || { id: inv.id, v: {} };
      T.ui.draftRaw.touched = true;
      const bad = inv.lines.findIndex((l) => T.lineErrors(l).length);
      if (bad >= 0) {
        document.getElementById('line-errs').textContent = T.views.draft.errText(inv);
        const k = T.lineErrors(inv.lines[bad])[0];
        const i = document.querySelector('[data-i="' + bad + '"][data-k="' + k + '"]');
        if (i) { i.setAttribute('aria-invalid', 'true'); i.classList.add('is-err'); i.focus(); }
        return;
      }
      if (inv.dias !== null && inv.dias !== undefined && !(Number.isInteger(inv.dias) && inv.dias >= 0 && inv.dias <= 180)) return T.fieldError(document.querySelector('[name=dias]'), 'Número entero de 0 a 180 días.');
      T.save();
      T.go('#/facturas/' + inv.id + '/emitir');
    },
  },
};

/* ---------- Documento de factura (vista previa y PDF) ---------- */
T.invoiceDoc = (inv) => {
  const c = T.client(inv.clientId);
  const f = inv.snap || T.snapshot(c); // datos fijados al emitir
  const t = T.totals(inv);
  const orig = inv.rectifica && T.inv(inv.rectifica);
  return `<div class="doc">
    <div class="dhead"><div><div class="brand" style="width:auto"><span class="brand-mark"><i></i><i></i><i></i></span><span class="brand-name">Turbine<b>H</b></span></div>
      <div class="small" style="margin-top:8px">TurbineH S.L. · B99999999<br>Av. de Ranillas 1, 50018 Zaragoza</div></div>
      <div class="r"><h2>${inv.tipo === 'RECTIFICATIVA' ? 'FACTURA RECTIFICATIVA' : 'FACTURA'}</h2><div>${inv.numero ? 'Nº <b>' + inv.numero + '</b>' : 'Nº se asignará al emitir'}</div>
      <div class="small">Fecha: ${T.dmy(inv.emision || T.TODAY)}${inv.tipo !== 'RECTIFICATIVA' ? ' · Vence: ' + T.dmy(inv.vencimiento || T.addDays(T.TODAY, T.invDays(inv))) : ''}</div>
      ${orig ? '<div class="small">Rectifica la factura ' + orig.numero + ' (BR-09)</div>' : ''}${inv.periodo ? '<div class="small">Periodo ' + inv.periodo + '</div>' : ''}${inv.migrada ? '<div class="small">Factura histórica migrada</div>' : ''}</div></div>
    <div><b>${T.esc(f.razon)}</b><br>${f.nif ? 'NIF ' + T.esc(f.nif) : '<span class="badge e">falta NIF</span>'}<br>${f.domicilio ? T.esc(f.domicilio) : '<span class="badge e">falta domicilio fiscal</span>'}</div>
    <div class="doc-t"><table><thead><tr><th scope="col">Concepto</th><th scope="col" class="r">Cantidad</th><th scope="col" class="r">Precio</th><th scope="col" class="r">Dto.</th><th scope="col" class="r">IVA</th><th scope="col" class="r">Importe</th></tr></thead><tbody>
      ${inv.lines.map((l) => '<tr><td>' + T.esc(l.concepto) + '</td><td class="r">' + String(l.cantidad).replace('.', ',') + '</td><td class="r">' + T.money(l.precio) + '</td><td class="r">' + (l.descuento || 0) + ' %</td><td class="r">' + l.iva + ' %</td><td class="r">' + T.money(T.lineBase(l)) + '</td></tr>').join('')}
    </tbody></table></div>
    <div class="tot"><div><span>Base imponible</span><span>${T.money(t.base)}</span></div>${Object.entries(t.byTax).filter(([k]) => Number(k)).map(([k, v]) => '<div><span>IVA ' + k + ' %</span><span>' + T.money(v) + '</span></div>').join('')}<div class="g"><span>Total</span><span>${T.money(t.total)} ${f.moneda}</span></div></div>
    ${inv.motivo ? '<p class="small">Motivo: ' + T.esc(inv.motivo) + '</p>' : ''}
    <p class="small" style="margin-top:22px">Pago por transferencia a ES00 0000 0000 0000 0000 0000 indicando el número de factura.</p></div>`;
};
T.printInvoice = (inv) => T.printView('Factura ' + (inv.numero || 'borrador'), T.invoiceDoc(inv));

/* ---------- UI-13 Vista previa y emisión ---------- */
T.views.emit = {
  menu: 'invoices',
  render(p) {
    const g = guardInv(p.id);
    if (!g.inv) return g.html;
    const inv = g.inv;
    if (inv.numero) { setTimeout(() => location.replace('#/facturas/' + inv.id)); return ''; }
    const checks = T.emitChecks(inv);
    const failed = checks.filter((x) => !x.ok);
    const ret = T.retentionReasons(inv);
    const blocked = inv.estado === 'RETENIDA';
    const c = T.client(inv.clientId);
    const ct = T.billingContact(c);
    const label = ret.length ? 'Enviar a aprobación' : 'Emitir y enviar factura';
    const fix = failed[0];
    return `${T.head('Vista previa y emisión', '<a class="btn" href="#/facturas/' + inv.id + '/borrador">Volver al borrador</a><button class="btn p" data-act="emit" ' + (!failed.length && !blocked ? '' : 'disabled') + '>' + label + '</button>',
      '<a href="#/facturas">Facturas</a> / <a href="#/facturas/' + inv.id + '/borrador">Borrador</a> / Vista previa')}
      ${fix ? `<div class="alert e" role="alert"><div><b>No se puede emitir todavía.</b> ${T.esc(fix.err)}<div class="acts">${fix.key === 'fiscal' ? '<button class="btn sm" data-act="fixFiscal" data-field="' + (fix.faltan.includes('domicilio fiscal') ? 'domicilio' : 'nif') + '">Completar ' + (fix.faltan.includes('domicilio fiscal') ? 'domicilio fiscal' : 'datos fiscales') + '</button>' : '<a class="btn sm" href="' + fix.fix + '">Corregir en el borrador</a>'}</div></div></div>`
        : blocked ? '<div class="alert w"><div>Retenida a la espera de un Administrador. No se puede emitir hasta que se apruebe.</div></div>'
        : `<div class="alert ${ret.length ? 'w' : 'i'}"><div>${ret.length ? 'Al pulsar «Enviar a aprobación», <b>la factura quedará pendiente de aprobación de un Administrador</b> (CU-13). Motivo: ' + ret.join(' y ') + '. No se asigna número ni se envía todavía.' : 'Se emitirá con el número <b>' + T.db.config.series.find((s) => s.codigo === (inv.serie || T.serieFor('ORDINARIA'))).prefijo + T.pad(T.db.config.series.find((s) => s.codigo === (inv.serie || T.serieFor('ORDINARIA'))).ultimo + 1) + '</b> y se enviará a ' + (ct ? T.esc(ct.nombre) + ' &lt;' + T.esc(ct.correo) + '&gt;' : '<b>ningún contacto de facturación</b>') + '. Vence el ' + T.dmy(T.addDays(T.TODAY, T.invDays(inv))) + ' · total ' + T.money(T.totals(inv).total) + ' ' + c.moneda + '.'}</div></div>`}
      <div class="split">
        ${T.invoiceDoc(inv)}
        <div class="stack">
          <section class="card"><h2>Comprobaciones antes de emitir</h2><ul class="checks">
            ${checks.map((x) => '<li><span class="' + (x.ok ? 'y' : 'n') + '" aria-hidden="true">' + (x.ok ? '✓' : '✕') + '</span><div>' + x.txt + '<span class="sr">: ' + (x.ok ? 'correcto' : 'con errores') + '</span>' + (x.ok ? '' : '<div class="small err-t">' + T.esc(x.err) + '</div>') + '</div></li>').join('')}
          </ul></section>
          <section class="card"><h2>Qué pasará</h2><p class="small" style="margin:0">${ret.length && !blocked ? 'Quedará retenida. Cuando un Administrador la apruebe, podrás emitirla desde aquí sin volver a retenerla.' : 'Se asigna el número, se genera el PDF con los datos fiscales de hoy y se envía al contacto de facturación. Si el envío falla, la factura sigue emitida con el mismo número y se abre una incidencia de entrega.'}</p></section>
        </div>
      </div>`;
  },
  acts: {
    fixFiscal(el) { const inv = T.inv(T.current.params.id); T.ui.returnTo = '#/facturas/' + inv.id + '/emitir'; T.ui.focusField = el.dataset.field; T.go('#/clientes/' + inv.clientId + '/editar'); },
    emit(el) {
      el.disabled = true; // evita la doble emisión
      const inv = T.inv(T.current.params.id);
      if (!inv || inv.numero || inv.estado === 'RETENIDA') return T.refresh();
      if (T.emitChecks(inv).some((x) => !x.ok)) return T.refresh();
      const ret = T.retentionReasons(inv);
      if (ret.length) {
        inv.estado = 'RETENIDA';
        inv.history.push({ fecha: T.TODAY, texto: 'Retenida para aprobación: ' + ret.join(' y ') });
        T.requestApproval({ tipo: 'FACTURA_RETENIDA', clientId: inv.clientId, resumen: 'Factura ' + inv.tipo.toLowerCase() + ' ' + T.money(T.totals(inv).total) + ' EUR', impacto: T.totals(inv).total, payload: { invId: inv.id, motivo: ret.join(' y '), snap: { tipo: inv.tipo, dias: T.invDays(inv), lines: JSON.parse(JSON.stringify(inv.lines)) } } });
        T.save(); T.go('#/facturas/' + inv.id + '/borrador'); T.toast('Factura enviada a aprobación.');
        return;
      }
      const comm = T.emit(inv);
      T.save();
      T.go('#/facturas/' + inv.id);
      T.toast(comm && comm.resultado === 'ENTREGADA' ? 'Factura ' + inv.numero + ' emitida y enviada.' : 'Factura ' + inv.numero + ' emitida, pero el envío ha fallado.', comm && comm.resultado === 'ENTREGADA' ? 'ok' : 'err');
    },
  },
};

/* ---------- UI-14 Detalle de factura ---------- */
T.views.invoice = {
  menu: 'invoices',
  render(p) {
    const g = guardInv(p.id);
    if (!g.inv) return g.html;
    const inv = g.inv;
    if (!inv.numero) { setTimeout(() => location.replace(T.invHref(inv))); return ''; }
    const c = T.client(inv.clientId);
    const t = T.totals(inv);
    const s = T.invState(inv);
    const cur = T.invCurrency(inv);
    const rects = T.db.invoices.filter((r) => r.rectifica === inv.id);
    const pendingOp = T.db.approvals.find((a) => a.tipo === 'OPERACION_FACTURA' && a.payload.invId === inv.id && T.isOpenAppr(a));
    const cobros = T.cobros(inv);
    const rec = inv.recordatorios || {};
    const next = T.nextReminder(inv);
    const canOp = inv.tipo !== 'RECTIFICATIVA' && !T.CLOSED.includes(inv.estado) && !pendingOp && !inv.migrada;
    const firstSend = inv.comms.find((x) => x.tipo === 'FACTURA');
    const sendFailed = firstSend && firstSend.resultado !== 'ENTREGADA' && !firstSend.resuelta;
    const credit = T.credit(inv);
    return `${T.head('Factura ' + inv.numero, '<button class="btn" data-act="pdf">' + T.icon('print') + ' PDF</button><button class="btn" data-act="incident">Crear incidencia</button>' + (canOp ? '<button class="btn d" data-act="op">Rectificar, anular o declarar incobrable</button>' : ''),
      '<a href="#/facturas">Facturas</a> / ' + inv.numero,
      T.badge(s) + ' ' + T.clientLink(c.id) + '<span>Emitida ' + T.dmy(inv.emision) + '</span>' + (inv.tipo !== 'RECTIFICATIVA' ? '<span>Vence ' + T.dmy(inv.vencimiento) + '</span>' : '') + '<span>Total ' + T.money(t.total) + ' ' + cur + '</span>' + (inv.tipo !== 'RECTIFICATIVA' ? '<span>Pendiente ' + T.money(T.pending(inv)) + ' ' + cur + '</span>' : '') + '<span>' + (inv.tipo === 'RECURRENTE' ? 'Recurrente (periodo ' + inv.periodo + ')' : inv.tipo === 'PUNTUAL' ? (inv.migrada ? 'Histórica migrada' : 'Puntual') : 'Rectificativa de ' + T.invLink(T.inv(inv.rectifica))) + '</span>')}
      ${sendFailed ? '<div class="alert e" role="alert"><div><b>Factura emitida. Falló el envío</b> a ' + T.esc(firstSend.destinatario) + '. La factura conserva su número.' + (firstSend.incidente ? '<div class="acts"><a class="btn sm" href="#/incidencias/' + firstSend.incidente + '">Ver incidencia</a></div>' : '') + '</div></div>' : ''}
      ${credit ? '<div class="alert ok"><div><b>Saldo a favor del cliente: ' + T.money(credit) + ' ' + cur + '.</b> Se ha cobrado más que el importe vigente tras la rectificación. Puede compensarse en la próxima factura o devolverse.</div></div>' : ''}
      ${pendingOp ? '<div class="alert w"><div>Hay una operación pendiente de aprobación sobre esta factura: <b>' + T.esc(pendingOp.resumen) + '</b>. No tiene efecto hasta que se apruebe.' + (T.isAdmin() ? ' <a href="#/aprobaciones/' + pendingOp.id + '">Ver solicitud</a>' : ' <a href="#/solicitudes/' + pendingOp.id + '">Ver solicitud</a>') + '</div></div>' : ''}
      ${rects.length ? '<div class="alert i"><div>Rectificada por ' + rects.map((r) => T.invLink(r) + ' (' + T.money(T.totals(r).total) + ')').join(', ') + '. Importe vigente: <b>' + T.money(T.netTotal(inv)) + ' ' + cur + '</b>. La factura original no se modifica (BR-09).</div></div>' : ''}
      ${inv.cierre ? '<div class="alert i"><div>' + T.esc(T.LABEL[inv.estado] || inv.estado) + ' el ' + T.dmy(inv.cierre.fecha) + ' con ' + T.money(inv.cierre.pendiente) + ' ' + cur + ' pendientes. ' + T.esc(inv.cierre.motivo) + '</div></div>' : ''}
      <section class="card"><h2>Comunicaciones</h2>
        ${T.table([{ h: 'Fecha' }, { h: 'Tipo' }, { h: 'Canal' }, { h: 'Destinatario' }, { h: 'Plantilla' }, { h: 'Resultado' }, { h: '' }],
          inv.comms.map((x) => `<tr><td>${T.dm(x.fecha)}</td><td>${T.TPL_LABEL[x.tipo]}</td><td>${x.canal}</td><td>${T.esc(x.destinatario)}</td><td>${x.plantilla}</td><td>${T.badge(x.resultado)}${x.resuelta ? ' <span class="small">reenviada</span>' : ''}</td><td class="r nowrap">${x.cuerpo ? '<button class="btn sm l" data-act="viewComm" data-id="' + x.id + '">Ver</button>' : ''}${x.resultado !== 'ENTREGADA' && !x.resuelta ? '<button class="btn sm" data-act="resend" data-id="' + x.id + '">Reenviar</button>' : ''}</td></tr>`), inv.migrada ? 'Factura migrada: no se envió desde este sistema.' : 'Sin comunicaciones.')}
        ${T.isOverdue(inv) && !rec.suspendidos ? '<div class="btnbar mt"><button class="btn sm" data-act="sendNotice">Enviar aviso de impago ahora</button></div>' : ''}
      </section>
      <div class="grid2">
        <section class="card"><h2>Recordatorios</h2>
          ${inv.tipo === 'RECTIFICATIVA' || T.pending(inv) <= 0 ? '<p class="muted">No aplica: la factura no tiene importe pendiente.</p>' : rec.suspendidos
            ? '<div class="alert w"><div>Recordatorios <b>suspendidos</b> desde el ' + T.dmy(rec.desde) + ' hasta la revisión del ' + T.dmy(rec.revision) + '. Motivo: ' + T.esc(rec.motivo) + '</div></div><button class="btn" data-act="resumeRem">Reanudar recordatorios</button>'
            : '<p>Estado: <b>activos</b>' + (next ? ' · próximo: ' + T.TPL_LABEL[next.tipo].toLowerCase() + ' el ' + T.dmy(next.fecha) : '') + '</p><p class="small">Política vigente: recordatorio ' + T.db.config.recordatorioPrevio + ' días antes, aviso ' + T.db.config.recordatorioVencimiento + ' días después del vencimiento y repetición cada ' + T.db.config.impagoCada + ' días.</p><button class="btn" data-act="suspend">Suspender recordatorios</button>'}
        </section>
        <section class="card"><h2>Cobros y conciliaciones</h2>
          ${T.table([{ h: 'Fecha' }, { h: 'Movimiento' }, { h: 'Importe', r: 1 }, { h: 'Tipo' }], cobros.map((x) => `<tr><td>${T.dm(x.mov.fecha)}</td><td>${x.mov.fuente} · ${T.esc(x.mov.concepto)}</td><td class="r">${T.money(x.importe)}</td><td>${x.mov.conciliadoPor && x.mov.conciliadoPor.startsWith('Sistema') ? 'Automática' : 'Manual'}</td></tr>`), inv.migrada && inv.pagado ? 'Cobrada antes de la migración.' : 'Sin cobros asociados.')}
          ${T.pending(inv) > 0 ? '<a class="btn sm l mt" href="#/cobros">Conciliar un movimiento</a>' : ''}
        </section>
      </div>
      <div class="grid2">
        <section class="card"><h2>Historial de estados</h2><ul class="tl">${inv.history.map((h) => '<li><b>' + T.dm(h.fecha) + '</b>' + T.esc(h.texto) + '</li>').join('')}</ul></section>
        <section class="card"><h2>Líneas</h2>${T.table([{ h: 'Concepto' }, { h: 'Base', r: 1 }, { h: 'IVA', r: 1 }], inv.lines.map((l) => '<tr><td>' + T.esc(l.concepto) + '</td><td class="r">' + T.money(T.lineBase(l)) + '</td><td class="r">' + l.iva + ' %</td></tr>'), '', 'keep')}
          <dl class="dl keep2 mt">${T.views.draft.totHtml(t)}</dl></section>
      </div>`;
  },
  acts: {
    pdf() { T.printInvoice(T.inv(T.current.params.id)); },
    incident() { const inv = T.inv(T.current.params.id); T.incidentModal({ clientId: inv.clientId, invoiceId: inv.id }); },
    viewComm(el) {
      const inv = T.inv(T.current.params.id);
      const x = inv.comms.find((cm) => cm.id === el.dataset.id);
      T.modal({ title: T.TPL_LABEL[x.tipo] + ' · ' + T.dmy(x.fecha), body: '<p class="small">Para: ' + T.esc(x.destinatario) + ' · plantilla ' + x.plantilla + ' · ' + (T.LABEL[x.resultado] || x.resultado).toLowerCase() + '</p><div class="preview-mail" lang="' + (x.plantilla.match(/\((\w+)\)/) || [0, 'es'])[1] + '"><div class="s">' + T.esc(x.asunto) + '</div><div class="b">' + T.esc(x.cuerpo) + '</div></div>' });
    },
    resend(el) {
      const inv = T.inv(T.current.params.id);
      const old = inv.comms.find((x) => x.id === el.dataset.id);
      const c = T.client(inv.clientId);
      const ct = T.billingContact(c);
      if (ct && ct.rebota) {
        return T.modal({
          title: 'El destinatario sigue rebotando',
          body: '<p>El correo <b>' + T.esc(ct.correo) + '</b> ya ha rebotado. Corrige el destinatario antes de reenviar.</p>',
          foot: '<button class="btn" data-act="close">Cancelar</button>' + (old.incidente ? '<a class="btn p" href="#/incidencias/' + old.incidente + '">Corregir en la incidencia</a>' : '<a class="btn p" href="#/clientes/' + c.id + '/contactos">Corregir el contacto</a>'),
        });
      }
      const n = T.resendComm(inv, old);
      T.save(); T.refresh(); T.toast(n.resultado === 'ENTREGADA' ? 'Comunicación reenviada.' : 'El reenvío ha fallado.', n.resultado === 'ENTREGADA' ? 'ok' : 'err');
    },
    sendNotice() {
      const inv = T.inv(T.current.params.id);
      if (inv.recordatorios.suspendidos) return T.toast('Los recordatorios están suspendidos. Reanúdalos para enviar avisos.', 'err');
      const n = T.sendComm(inv, 'AVISO_IMPAGO');
      T.save(); T.refresh(); T.toast(n.resultado === 'ENTREGADA' ? 'Aviso de impago enviado.' : 'El aviso ha rebotado: se ha abierto una incidencia.', n.resultado === 'ENTREGADA' ? 'ok' : 'err');
    },
    suspend() {
      const inv = T.inv(T.current.params.id);
      T.modal({
        title: 'Suspender recordatorios',
        body: T.field({ label: 'Motivo', name: 'motivo', type: 'textarea', req: true, ph: 'Por ejemplo, el cliente ha acordado un plan de pagos' }) + T.field({ label: 'Fecha de revisión', name: 'revision', type: 'date', req: true, value: T.addDays(T.TODAY, 14), hint: 'Ese día se crea una tarea para revisar la suspensión.', attrs: ' min="' + T.addDays(T.TODAY, 1) + '"' }),
        foot: '<button class="btn" data-act="close">Cancelar</button><button class="btn p" data-act="ok">Suspender recordatorios</button>',
        acts: {
          ok(b) {
            const m = b.closest('.modal');
            T.clearErrors(m);
            const d = T.formData(m);
            if (!d.motivo.trim()) return T.fieldError(m.querySelector('[name=motivo]'), 'Indica el motivo.');
            if (!d.revision || d.revision <= T.TODAY) return T.fieldError(m.querySelector('[name=revision]'), 'Elige una fecha posterior a hoy.');
            inv.recordatorios = { suspendidos: true, motivo: d.motivo.trim(), revision: d.revision, desde: T.TODAY, por: T.me().id };
            inv.history.push({ fecha: T.TODAY, texto: 'Recordatorios suspendidos hasta ' + T.dmy(d.revision) + ': ' + d.motivo.trim() });
            T.db.tasks.push({ id: T.uid('t'), clientId: inv.clientId, texto: 'Revisar suspensión de recordatorios de ' + inv.numero, fecha: d.revision, responsable: T.client(inv.clientId).responsable, hecha: false });
            T.audit('Suspender recordatorios', 'Factura ' + inv.numero, d.motivo.trim(), [{ campo: 'recordatorios', antes: 'activos', despues: 'suspendidos' }]);
            T.save(); T.closeModal(); T.refresh(); T.toast('Recordatorios suspendidos.');
          },
        },
      });
    },
    resumeRem() {
      const inv = T.inv(T.current.params.id);
      inv.recordatorios = { suspendidos: false };
      inv.history.push({ fecha: T.TODAY, texto: 'Recordatorios reanudados' });
      T.audit('Reanudar recordatorios', 'Factura ' + inv.numero, '', [{ campo: 'recordatorios', antes: 'suspendidos', despues: 'activos' }]);
      T.save(); T.refresh(); T.toast('Recordatorios reanudados.');
    },
    op() { T.opModal(T.inv(T.current.params.id)); },
  },
};

/* UI-15 Operación excepcional: la rectificación parte del importe vigente (tras rectificaciones anteriores) */
T.opModal = (inv) => {
  const draw = (m) => {
    const op = m.querySelector('[name=op]:checked').value;
    const box = m.querySelector('#op-body');
    if (op === 'RECTIFICAR') {
      if (!m.querySelector('[name=np0]')) {
        box.innerHTML = '<div class="tw"><table><thead><tr><th scope="col">Concepto</th><th scope="col" class="r">Importe vigente</th><th scope="col" class="r" style="width:170px">Nuevo precio</th></tr></thead><tbody>' +
          inv.lines.map((l, i) => '<tr><td>' + T.esc(l.concepto) + '</td><td class="r">' + T.money(T.lineBase({ ...l, precio: T.effPrice(inv, i) })) + '</td><td><input type="text" inputmode="decimal" name="np' + i + '" value="' + T.money(T.effPrice(inv, i)) + '" data-input="redraw" aria-label="Nuevo precio de ' + T.esc(l.concepto) + '"></td></tr>').join('') +
          '</tbody></table></div>';
        T.enhance(box);
      }
      const nuevos = inv.lines.map((l, i) => T.num(m.querySelector('[name=np' + i + ']').value));
      const d = T.rectDelta(inv, nuevos);
      const cur = T.netTotal(inv);
      m.querySelector('#op-note').innerHTML = nuevos.some((x) => !Number.isFinite(x) || x < 0) ? 'Revisa los precios: hay alguno no válido.' : d.lines.length
        ? 'Importe vigente: ' + T.money(cur) + ' → nuevo: <b>' + T.money(T.r2(cur + d.total)) + '</b>. Se emitirá una factura rectificativa por <b>' + T.money(d.total) + ' EUR</b> vinculada a la original, que no se modifica (BR-09).' + (inv.pagado > T.r2(cur + d.total) ? ' Como ya se cobraron ' + T.money(inv.pagado) + ', quedará un saldo a favor del cliente.' : '')
        : 'Cambia algún precio para calcular la rectificativa.';
    } else {
      box.innerHTML = '';
      m.querySelector('#op-note').innerHTML = {
        ANULAR: 'La factura quedará ANULADA. Solo procede si se emitió por error; conserva su número.',
        INCOBRABLE: 'La deuda pendiente (' + T.money(T.pending(inv)) + ' EUR) se declarará incobrable y dejarán de enviarse recordatorios. No cuenta como cobro.',
        CANCELAR: 'Se cancelará la deuda pendiente (' + T.money(T.pending(inv)) + ' EUR) por acuerdo con el cliente. No cuenta como cobro.',
      }[op];
    }
  };
  T.modal({
    title: 'Operación excepcional sobre ' + inv.numero,
    wide: true,
    body: `<fieldset class="seg-wrap"><legend class="sr">Operación</legend><div class="segmented">${[['RECTIFICAR', 'Rectificar'], ['ANULAR', 'Anular'], ['INCOBRABLE', 'Declarar incobrable'], ['CANCELAR', 'Cancelar deuda']].map(([k, l], i) => '<label><input type="radio" name="op" value="' + k + '" ' + (i ? '' : 'checked') + ' data-change="redraw"><span>' + l + '</span></label>').join('')}</div></fieldset>
      <div id="op-body"></div>
      ${T.field({ label: 'Motivo', name: 'motivo', type: 'textarea', req: true })}
      <div class="alert w"><div>La operación exige la aprobación de otro Administrador o del Superadministrador. Quedará pendiente, sin efecto, hasta entonces.</div></div>
      <div class="alert i" aria-live="polite"><div id="op-note"></div></div>`,
    foot: '<button class="btn" data-act="close">Cancelar</button><button class="btn p" data-act="ok">Enviar a aprobación</button>',
    onMount: draw,
    acts: {
      redraw: (el) => {
        const m = el.closest('.modal');
        if (el.name === 'op') m.querySelector('#op-body').innerHTML = '';
        draw(m);
      },
      ok(b) {
        const m = b.closest('.modal');
        T.clearErrors(m);
        const d = T.formData(m);
        const label = { RECTIFICAR: 'Rectificar', ANULAR: 'Anular', INCOBRABLE: 'Declarar incobrable', CANCELAR: 'Cancelar deuda de' }[d.op];
        const payload = { invId: inv.id, op: d.op, motivo: d.motivo.trim(), baseTotal: T.netTotal(inv) };
        let resumen = label + ' ' + inv.numero;
        let impacto = T.pending(inv);
        if (d.op === 'RECTIFICAR') {
          const nuevos = inv.lines.map((l, i) => T.num(d['np' + i]));
          const badI = nuevos.findIndex((x) => !Number.isFinite(x) || x < 0 || x > 1e7);
          if (badI >= 0) return T.fieldError(m.querySelector('[name=np' + badI + ']'), 'Precio no válido. Usa el formato 1.250,00.');
          const delta = T.rectDelta(inv, nuevos);
          if (!delta.lines.length) return T.fieldError(m.querySelector('[name=np0]'), 'El importe rectificado es igual al vigente.');
          payload.nuevas = inv.lines.map((l, i) => ({ concepto: l.concepto, precio: nuevos[i] }));
          resumen += ' (' + T.money(T.netTotal(inv)) + ' → ' + T.money(T.r2(T.netTotal(inv) + delta.total)) + ')';
          impacto = Math.abs(delta.total);
        }
        if (!payload.motivo) return T.fieldError(m.querySelector('[name=motivo]'), 'Indica el motivo.');
        T.requestApproval({ tipo: 'OPERACION_FACTURA', clientId: inv.clientId, resumen, impacto, payload });
        inv.history.push({ fecha: T.TODAY, texto: 'Solicitada operación: ' + resumen });
        T.save(); T.closeModal(); T.refresh(); T.toast('Operación enviada a aprobación.');
      },
    },
  });
};

T.route('#/facturas', 'invoices');
T.route('#/facturas/:id/borrador', 'draft');
T.route('#/facturas/:id/emitir', 'emit');
T.route('#/facturas/:id', 'invoice');
