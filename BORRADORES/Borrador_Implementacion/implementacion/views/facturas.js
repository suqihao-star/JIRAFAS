/* UI-11 Facturas · UI-12 Borrador · UI-13 Vista previa y emisión · UI-14 Detalle · UI-15 Rectificar, anular o declarar incobrable */
(function () {
  'use strict';
  const V = window.V;
  const migaFactura = (f, extra) => '<a href="#/facturas">Facturas</a> / ' + (extra ? '<a href="#/facturas/' + f.id + '">' + V.esc(f.numero || 'Borrador') + '</a> / ' + extra : V.esc(f.numero || 'Borrador'));

  /* ============================================================ UI-11 */
  V.vistas.facturas = {
    render() {
      const f = (V.ui.filtroFacturas = V.ui.filtroFacturas || {});
      const l = V.F.facturacion.buscarFacturas(f);
      return V.cabecera('Facturas', '<button class="btn" data-act="exportar">' + V.icono('download') + ' Exportar CSV</button><button class="btn p" data-act="nueva">Nueva factura puntual</button>') +
        `<form class="card filters" data-submit="nada"><div class="row wrap">
          ${V.campo({ label: 'Buscar', name: 'texto', type: 'search', value: f.texto || '', ph: 'Número, cliente o NIF', on: 'filtrar', cls: 'grow' })}
          ${V.campo({ label: 'Estado', name: 'estado', type: 'select', value: f.estado || '', on: 'filtrar', options: [['', 'Todos'], ['BORRADOR', 'Borrador'], ['RETENIDA', 'Retenida'], ['ENVIADA', 'Enviada'], ['VENCIDA', 'Vencida'], ['PARCIALMENTE_CONCILIADA', 'Cobro parcial'], ['PAGADA', 'Pagada'], ['ANULADA', 'Anulada'], ['INCOBRABLE', 'Incobrable']] })}
          ${V.campo({ label: 'Tipo', name: 'tipo', type: 'select', value: f.tipo || '', on: 'filtrar', options: [['', 'Todos'], ['RECURRENTE', 'Recurrente'], ['PUNTUAL', 'Puntual'], ['RECTIFICATIVA', 'Rectificativa']] })}
          ${V.campo({ label: 'Desde', name: 'desde', type: 'date', value: f.desde || '', on: 'filtrar' })}${V.campo({ label: 'Hasta', name: 'hasta', type: 'date', value: f.hasta || '', on: 'filtrar' })}
        </div><p class="small">${l.length} facturas</p></form>
        <div class="card">${V.tabla([{ h: 'Número' }, { h: 'Cliente' }, { h: 'Tipo' }, { h: 'Emisión' }, { h: 'Vence' }, { h: 'Total', r: 1 }, { h: 'Pendiente', r: 1 }, { h: 'Estado' }],
          l.slice(0, 200).map(({ factura: x, cliente: c, estado }) => `<tr><td>${V.enlaceFactura(x)}${x.periodoFacturado ? '<div class="small">' + V.mes(x.periodoFacturado) + '</div>' : ''}</td><td>${V.enlaceCliente(c)}</td><td>${V.texto(x.tipo)}</td><td>${V.dmy(x.fechaEmision) || '—'}</td><td>${V.dmy(x.fechaVencimiento) || '—'}</td><td class="r nowrap">${V.din(x.total)}</td><td class="r nowrap">${x.estaPendienteDeCobro() ? V.din(x.saldoPendiente) : '—'}</td><td>${V.insignia(x.retenida && x.esEditable ? 'RETENIDA' : estado)}</td></tr>`), 'No hay facturas con esos filtros.')}</div>`;
    },
    acts: {
      nada() {},
      filtrar(el) { V.ui.filtroFacturas = V.datos(el.closest('form')); clearTimeout(V._tf); V._tf = setTimeout(() => { V.refrescar(); const i = document.querySelector('[name=' + el.name + ']'); if (i) i.focus(); }, el.type === 'search' ? 250 : 0); },
      nueva() {
        const cs = V.F.clientes.buscarClientes({});
        V.dialogo({ titulo: 'Nueva factura puntual', cuerpo: V.campo({ label: 'Cliente', name: 'idCliente', type: 'select', options: cs.map((x) => [x.cliente.id, x.cliente.nombreComercial]) }),
          pie: '<button class="btn" data-act="close">Cancelar</button><button class="btn p" data-act="ok">Crear borrador</button>',
          acts: { ok(b) { const id = b.closest('.modal').querySelector('[name=idCliente]').value; const r = V.ejecutar(() => V.F.facturacion.crearBorrador(id)); if (r.ok) { V.cerrarDialogo(); V.ir('#/facturas/' + r.valor.id + '/borrador'); } } } });
      },
      exportar() {
        const filas = V.F.facturacion.buscarFacturas(V.ui.filtroFacturas || {}).map(({ factura: x, cliente: c, estado }) => [x.numero || 'Borrador', c.nombreComercial, x.tipo, V.dmy(x.fechaEmision), V.dmy(x.fechaVencimiento), x.total.formatear(), x.estaPendienteDeCobro() ? x.saldoPendiente.formatear() : '0,00', estado]);
        const celda = (s) => (/[";\n]/.test(String(s)) ? '"' + String(s).replace(/"/g, '""') + '"' : s);
        V.descargar('facturas.csv', '﻿' + [['Número', 'Cliente', 'Tipo', 'Emisión', 'Vencimiento', 'Total', 'Pendiente', 'Estado'], ...filas].map((r) => r.map(celda).join(';')).join('\n'), 'text/csv;charset=utf-8');
      },
    },
  };

  /* ============================================================ UI-12 */
  const filaLinea = (l, i) => `<tr data-i="${i}">
    <td><input name="concepto" value="${V.esc(l.concepto)}" aria-label="Concepto línea ${i + 1}" data-input="recalcular"></td>
    <td><input name="cantidad" value="${V.esc(l.cantidad)}" inputmode="decimal" class="num" aria-label="Cantidad" data-input="recalcular"></td>
    <td><input name="precioUnitario" value="${V.esc(l.precioUnitario)}" inputmode="decimal" class="num" aria-label="Precio unitario" data-input="recalcular"></td>
    <td><input name="descuento" value="${V.esc(l.descuento)}" inputmode="decimal" class="num" aria-label="Descuento %" data-input="recalcular"></td>
    <td><input name="porcentajeImpuesto" value="${V.esc(l.porcentajeImpuesto)}" inputmode="decimal" class="num" aria-label="IVA %" data-input="recalcular"></td>
    <td class="r nowrap" data-importe></td><td><button type="button" class="iconbtn sm" data-act="quitarLinea" aria-label="Quitar línea ${i + 1}">${V.icono('close')}</button></td></tr>`;
  const leerLineas = (raiz) => [...raiz.querySelectorAll('tbody tr[data-i]')].map((tr) => V.datos(tr));
  V.vistas.borrador = {
    menu: 'invoices',
    render(p) {
      const d = V.F.facturacion.obtenerFactura(p.id);
      const f = d.factura;
      if (!f.esEditable) { location.replace('#/facturas/' + f.id); return ''; }
      const lineas = V.ui.lineasBorrador && V.ui.lineasBorrador.id === f.id ? V.ui.lineasBorrador.lineas
        : f.lineas.map((l) => ({ concepto: l.concepto, cantidad: l.cantidad.replace('.', ','), precioUnitario: l.precioUnitario.formatear(), descuento: l.descuento.replace('.', ','), porcentajeImpuesto: l.porcentajeImpuesto.replace('.', ',') }));
      if (!lineas.length) lineas.push({ concepto: '', cantidad: '1', precioUnitario: '', descuento: '0', porcentajeImpuesto: '21' });
      return V.cabecera('Borrador de factura', `<button class="btn d" data-act="eliminar">Eliminar borrador</button>`, migaFactura(f), V.enlaceCliente(d.cliente) + ' · ' + V.texto(f.tipo) + (f.periodoFacturado ? ' · ' + V.mes(f.periodoFacturado) : '') + ' · ' + V.insignia(f.retenida ? 'RETENIDA' : 'BORRADOR')) +
        (f.tipo === 'RECURRENTE' ? V.alerta('w', 'Mensualidad generada automáticamente: cambiar su importe está reservado al Administrador y la deja retenida para aprobación (CU-10, FR-13).') : '') +
        (d.aprobacion && d.aprobacion.abierta ? V.alerta('w', 'Retenida: ' + V.esc(d.aprobacion.motivoRetencion) + (d.aprobacion.motivoDecision ? '<br>Información solicitada: ' + V.esc(d.aprobacion.motivoDecision) : '')) : '') +
        `<form class="card" data-submit="guardar" novalidate>
          <div class="tw keep lines"><table><thead><tr><th>Concepto</th><th class="r">Cantidad</th><th class="r">Precio unitario</th><th class="r">Dto. %</th><th class="r">IVA %</th><th class="r">Importe</th><th></th></tr></thead><tbody>${lineas.map(filaLinea).join('')}</tbody></table></div>
          <button type="button" class="btn sm l" data-act="anadirLinea">+ Añadir línea</button>
          <div class="row end">${V.campo({ label: 'Vencimiento (días)', name: 'diasVencimiento', type: 'number', value: f.diasVencimiento || '', hint: 'Vacío: el pactado con el cliente o el general.', attrs: ' min="1" max="180"' })}
            <dl class="totals" id="totales"></dl></div>
          <div class="btnbar end"><a class="btn" href="#/facturas">Volver</a><button class="btn" type="submit">Guardar borrador</button><button class="btn p" type="button" data-act="continuar">Vista previa y emisión</button></div>
        </form>`;
    },
    mount(raiz) { V.vistas.borrador.acts.recalcular(raiz.querySelector('input[name=concepto]')); },
    acts: {
      /** Los importes los calcula el dominio (LineaFactura con Dinero) a través de la fachada. */
      recalcular(el) {
        const form = el.closest('form');
        const lineas = leerLineas(form);
        V.ui.lineasBorrador = { id: V.actual.params.id, lineas };
        const r = V.ejecutar(() => V.F.facturacion.calcularTotales(lineas));
        if (!r.ok) return;
        const t = r.valor;
        form.querySelectorAll('tbody tr[data-i]').forEach((tr, i) => { tr.querySelector('[data-importe]').textContent = t.importes[i] ? t.importes[i].formatear() : Object.values(t.errores[i])[0] || ''; });
        form.querySelector('#totales').innerHTML = `<dt>Base imponible</dt><dd>${V.din(t.base, true)}</dd><dt>IVA</dt><dd>${V.din(t.impuestos, true)}</dd><dt class="tot">Total</dt><dd class="tot">${V.din(t.total, true)}</dd>`;
      },
      anadirLinea(el) { const form = el.closest('form'); V.ui.lineasBorrador = { id: V.actual.params.id, lineas: leerLineas(form).concat([{ concepto: '', cantidad: '1', precioUnitario: '', descuento: '0', porcentajeImpuesto: '21' }]) }; V.refrescar(); },
      quitarLinea(el) { const form = el.closest('form'); el.closest('tr').remove(); V.ui.lineasBorrador = { id: V.actual.params.id, lineas: leerLineas(form) }; V.refrescar(); },
      guardar(form, ev, seguir) {
        V.limpiarErrores(form);
        const r = V.ejecutar(() => V.F.facturacion.guardarBorrador(V.actual.params.id, { lineas: leerLineas(form), diasVencimiento: form.diasVencimiento.value }), form);
        if (!r.ok) return false;
        V.ui.lineasBorrador = null;
        if (seguir) V.ir('#/facturas/' + V.actual.params.id + '/emitir'); else { V.refrescar(); V.aviso('Borrador guardado.'); }
        return true;
      },
      continuar(el) { V.vistas.borrador.acts.guardar(el.closest('form'), null, true); },
      eliminar() { V.confirmar({ titulo: 'Eliminar borrador', texto: 'El borrador no se ha emitido y se borrará definitivamente (BR-09).', ok: 'Eliminar', peligro: true, alAceptar: () => { if (V.ejecutar(() => V.F.facturacion.eliminarBorrador(V.actual.params.id)).ok) { V.ui.lineasBorrador = null; V.ir('#/facturas'); V.aviso('Borrador eliminado.'); } } }); },
    },
  };

  /* ============================================================ UI-13 */
  const documento = (f, cliente, emisor, numero, emision, vence) => `<div class="doc"><div class="doc-h"><div><b>${V.esc(emisor)}</b></div><div class="r"><h3>FACTURA ${V.esc(numero || '(se asigna al emitir)')}</h3><div>Fecha: ${V.dmy(emision)} · Vence: ${V.dmy(vence)}</div></div></div>
    <p><b>${V.esc(cliente.razonSocial)}</b><br>${V.esc(cliente.identificadorFiscal || '— sin NIF —')}<br>${V.esc(cliente.domicilioFiscal || '— sin domicilio fiscal —')}</p>
    <table class="doc-t"><thead><tr><th>Concepto</th><th class="r">Cant.</th><th class="r">Precio</th><th class="r">Dto.</th><th class="r">IVA</th><th class="r">Importe</th></tr></thead><tbody>
    ${f.lineas.map((l) => `<tr><td>${V.esc(l.concepto)}</td><td class="r">${l.cantidad.replace('.', ',')}</td><td class="r">${l.precioUnitario.formatear()}</td><td class="r">${l.descuento.replace('.', ',')} %</td><td class="r">${l.porcentajeImpuesto.replace('.', ',')} %</td><td class="r">${l.calcularImporte().formatear()}</td></tr>`).join('')}</tbody></table>
    <dl class="totals"><dt>Base imponible</dt><dd>${V.din(f.baseImponible, true)}</dd><dt>IVA</dt><dd>${V.din(f.impuestos, true)}</dd><dt class="tot">Total</dt><dd class="tot">${V.din(f.total, true)}</dd></dl></div>`;
  V.vistas.emitir = {
    menu: 'invoices',
    render(p) {
      const d = V.F.facturacion.previsualizarEmision(p.id);
      const f = d.factura;
      if (f.estaEmitida()) { location.replace('#/facturas/' + f.id); return ''; }
      const bloqueo = d.faltan.length ? V.alerta('e', '<b>No se puede emitir.</b> Faltan datos imprescindibles: ' + d.faltan.join(', ') + '. <a href="#/clientes/' + d.cliente.id + '/editar">Completar datos del cliente</a> (CU-12 FE-1).') : '';
      const retencion = !d.faltan.length && d.causaRetencion ? (d.aprobacion && d.aprobacion.estado === 'APROBADA' ? V.alerta('ok', 'Aprobada por un Administrador: ya se puede emitir.') : V.alerta('w', '<b>Se retendrá para aprobación</b>: ' + V.esc(d.causaRetencion) + '. Un Administrador distinto de ti debe aprobarla (FR-13, BR-12).' + (d.aprobacion && d.aprobacion.abierta ? '<br>Ya está pendiente desde el ' + V.dmyHm(d.aprobacion.fechaSolicitud) + '.' : ''))) : '';
      return V.cabecera('Vista previa y emisión', '', migaFactura(f, 'Emitir'), V.enlaceCliente(d.cliente)) + bloqueo + retencion +
        `<div class="grid2"><section class="card">${documento(f, d.cliente, d.emisor, null, d.fechaEmision, d.fechaVencimiento)}</section>
        <section class="card"><h2>Antes de emitir</h2><dl class="dl"><dt>Fecha de emisión</dt><dd>${V.dmy(d.fechaEmision)}</dd><dt>Vencimiento</dt><dd>${V.dmy(d.fechaVencimiento)} (${d.diasVencimiento} días, ${d.origenVencimiento})</dd>
          <dt>Se enviará a</dt><dd>${d.contacto ? V.esc(d.contacto.nombre) + ' · ' + V.esc(d.contacto.correo) : V.insignia('ERROR') + ' sin contacto de facturación'}</dd><dt>Número</dt><dd>Se asigna al emitir, correlativo y sin huecos (BR-07)</dd></dl>
          <p class="small">Al emitir: se fijan los datos fiscales, se genera el PDF, se registra en auditoría y se envía por correo (SEC_04).</p>
          <div class="btnbar end"><a class="btn" href="#/facturas/${f.id}/borrador">Volver al borrador</a><button class="btn p" data-act="emitir" ${d.faltan.length || (d.aprobacion && d.aprobacion.abierta) ? 'disabled' : ''}>${d.causaRetencion && !(d.aprobacion && d.aprobacion.estado === 'APROBADA') ? 'Enviar a aprobación' : 'Emitir y enviar'}</button></div></section></div>`;
    },
    acts: {
      emitir() {
        const id = V.actual.params.id;
        const r = V.ejecutar(() => V.F.facturacion.emitirFactura(id));
        if (!r.ok) return;
        const v = r.valor;
        if (!v.correcto && !v.retenida) { V.aviso(v.causa, 'err'); V.refrescar(); return; }
        V.ir(v.retenida ? '#/facturas/' + id + '/borrador' : '#/facturas/' + id);
        V.aviso(v.causa);
      },
    },
  };

  /* ============================================================ UI-14 */
  V.vistas.detalleFactura = {
    menu: 'invoices',
    render(p) {
      const d = V.F.facturacion.obtenerFactura(p.id);
      const f = d.factura;
      if (f.esEditable) { location.replace('#/facturas/' + f.id + '/borrador'); return ''; }
      const pest = V.ui.pestFactura || 'documento';
      const susp = f.suspension && f.suspension.activa;
      let cuerpo;
      if (pest === 'documento') cuerpo = '<section class="card">' + documento(f, f.datosFiscalesEmision || d.cliente, (f.datosFiscalesEmision && f.datosFiscalesEmision.emisor) || 'TurbineH', f.numero, f.fechaEmision, f.fechaVencimiento) + '</section>';
      else if (pest === 'comunicaciones') {
        cuerpo = '<section class="card">' + V.tabla([{ h: 'Tipo' }, { h: 'Destinatario' }, { h: 'Fecha' }, { h: 'Intento' }, { h: 'Resultado' }, { h: '' }],
          d.comunicaciones.map((c) => `<tr><td>${V.texto(c.tipo)}<div class="small">Plantilla ${V.esc(c.versionPlantilla || '')} · ${V.texto(c.canal)}</div></td><td>${V.esc(c.correoDestinatario)}</td><td>${V.dmyHm(c.fechaEnvio)}</td><td>${c.numeroIntento}</td><td>${V.insignia(c.estado)}</td><td class="r">${['REBOTADA', 'FALLIDA'].includes(c.estado) ? '<button class="btn sm" data-act="reenviar" data-id="' + c.id + '">Corregir y reenviar</button>' : ''}</td></tr>`), 'Sin comunicaciones.') + '</section>';
      } else if (pest === 'cobros') {
        cuerpo = '<section class="card">' + V.tabla([{ h: 'Fecha' }, { h: 'Fuente' }, { h: 'Importe', r: 1 }, { h: 'Cómo' }, { h: 'Estado' }, { h: '' }],
          d.conciliaciones.map(({ conciliacion: c, movimiento: m }) => `<tr><td>${V.dmyHm(c.fecha)}</td><td>${V.texto(m.fuente)}<div class="small">${V.esc(m.concepto)}</div></td><td class="r nowrap">${V.din(c.importeAsignado, true)}</td><td>${c.regla ? 'Automática: ' + V.esc(c.regla) : 'Manual'}</td><td>${c.revertida ? V.insignia('REVERTIDA') + '<div class="small">' + V.esc(c.motivoReversion) + '</div>' : V.insignia('CONCILIADO')}</td><td class="r">${c.revertida ? '' : '<button class="btn sm" data-act="revertir" data-id="' + c.id + '">Deshacer</button>'}</td></tr>`), 'Sin cobros asociados.') + '</section>';
      } else cuerpo = '<section class="card"><ol class="timeline">' + f.historial.map((h) => '<li><time>' + V.dmy(h.fecha) + '</time> ' + V.esc(h.texto) + '</li>').join('') + '</ol></section>';
      return V.cabecera('Factura ' + V.esc(f.numero), `<button class="btn" data-act="pdf">${V.icono('print')} PDF</button>${d.puede.suspender ? (susp ? '<button class="btn" data-act="reanudar">Reanudar recordatorios</button>' : '<button class="btn" data-act="suspender">Suspender recordatorios</button>') : ''}${d.puede.operacion ? '<a class="btn" href="#/facturas/' + f.id + '/operacion">Rectificar, anular o incobrable</a>' : ''}`,
        migaFactura(f), [V.enlaceCliente(d.cliente), V.texto(f.tipo) + (f.periodoFacturado ? ' · ' + V.mes(f.periodoFacturado) : ''), V.insignia(d.estado)].join(' · ')) +
        (d.original ? V.alerta('i', 'Rectifica a <a href="#/facturas/' + d.original.id + '">' + V.esc(d.original.numero) + '</a>.') : '') +
        (d.rectificativas.length ? V.alerta('i', 'Rectificada por ' + d.rectificativas.map((x) => '<a href="#/facturas/' + x.id + '">' + V.esc(x.numero) + '</a>').join(', ') + '.') : '') +
        (susp ? V.alerta('w', 'Recordatorios suspendidos hasta el ' + V.dmy(f.suspension.fechaRevision) + ': ' + V.esc(f.suspension.motivo) + ' (CU-21).') : '') +
        `<div class="kpis">${V.kpi('Total', V.din(f.total, true))}${V.kpi('Cobrado', V.din(f.cobrado, true))}${V.kpi('Pendiente', f.estaPendienteDeCobro() ? V.din(f.saldoPendiente, true) : '0,00 ' + f.moneda, '', d.estado === 'VENCIDA' ? 'bad' : '')}${V.kpi('Emisión · vencimiento', V.dm(f.fechaEmision) + ' · ' + V.dm(f.fechaVencimiento))}</div>` +
        V.pestanas([['documento', 'Documento'], ['comunicaciones', 'Comunicaciones', d.comunicaciones.length], ['cobros', 'Cobros', d.conciliaciones.length], ['historial', 'Historial']], pest) + cuerpo;
    },
    acts: {
      tab(el) { V.ui.pestFactura = el.dataset.k; V.refrescar(); },
      pdf() { const r = V.ejecutar(() => V.F.facturacion.documento(V.actual.params.id)); if (r.ok) V.vistaImpresion('Documento PDF (simulado)', '<pre class="pdf">' + V.esc(r.valor) + '</pre>'); },
      suspender() {
        V.dialogo({ titulo: 'Suspender recordatorios (CU-21)', cuerpo: V.campo({ label: 'Motivo', name: 'motivo', type: 'textarea', req: true }) + V.campo({ label: 'Fecha de revisión', name: 'fechaRevision', type: 'date', req: true, hint: 'Ese día se reanudan y se avisa al responsable.' }),
          pie: '<button class="btn" data-act="close">Cancelar</button><button class="btn p" data-act="ok">Suspender</button>',
          acts: { ok(b) { const m = b.closest('.modal'); const d = V.datos(m); if (V.ejecutar(() => V.F.facturacion.suspenderRecordatorios(V.actual.params.id, d.motivo, d.fechaRevision), m).ok) { V.cerrarDialogo(); V.refrescar(); V.aviso('Recordatorios suspendidos.'); } } } });
      },
      reanudar() { if (V.ejecutar(() => V.F.facturacion.reanudarRecordatorios(V.actual.params.id)).ok) { V.refrescar(); V.aviso('Recordatorios reanudados.'); } },
      reenviar(el) {
        const d = V.F.facturacion.obtenerFactura(V.actual.params.id);
        V.dialogoReenvio(el.dataset.id, d.contactos);
      },
      revertir(el) { V.confirmar({ titulo: 'Deshacer conciliación', texto: 'El cobro vuelve a quedar disponible y la factura recupera su saldo. Queda registrado quién y por qué (FR-22).', motivo: 'Motivo', ok: 'Deshacer', alAceptar: (motivo) => { V.resultado(() => V.F.cobros.revertirConciliacion(el.dataset.id, motivo)); V.refrescar(); } }); },
    },
  };
  /** Diálogo de CU-19: elegir otro contacto o escribir un correo nuevo y reenviar con el mismo número. */
  V.dialogoReenvio = (idComunicacion, contactos) => V.dialogo({
    titulo: 'Corregir destinatario y reenviar',
    cuerpo: V.campo({ label: 'Contacto existente', name: 'idContacto', type: 'select', options: [['', 'Escribir un correo nuevo']].concat(contactos.map((c) => [c.id, c.nombre + ' · ' + c.correo])) }) +
      V.campo({ label: 'Correo nuevo', name: 'correo', type: 'email' }) + V.campo({ label: 'Nombre', name: 'nombre' }) + V.campo({ label: 'Desactivar el correo anterior', name: 'desactivarAnterior', type: 'switch', value: true }) +
      '<p class="small">Se reenvía el mismo documento con el mismo número (CU-19).</p>',
    pie: '<button class="btn" data-act="close">Cancelar</button><button class="btn p" data-act="ok">Reenviar</button>',
    acts: { ok(b) { const m = b.closest('.modal'); const d = V.datos(m); const r = V.ejecutar(() => V.F.facturacion.reenviarComunicacion(idComunicacion, d.idContacto ? { idContacto: d.idContacto } : d), m); if (r.ok) { V.cerrarDialogo(); V.refrescar(); V.aviso('Reenviada a ' + r.valor.correoDestinatario + ' (' + V.textoEstado(r.valor.estado).toLowerCase() + ').'); } } },
  });

  /* ============================================================ UI-15 */
  V.vistas.operacion = {
    menu: 'invoices',
    render(p) {
      const d = V.F.facturacion.obtenerFactura(p.id);
      const f = d.factura;
      const tipo = V.ui.tipoOperacion || 'RECTIFICACION';
      const abierta = d.operaciones.find((o) => o.abierta);
      return V.cabecera('Rectificar, anular o declarar incobrable', '', migaFactura(f, 'Operación'), V.enlaceCliente(d.cliente) + ' · ' + V.din(f.total, true) + ' · ' + V.insignia(d.estado)) +
        (abierta ? V.alerta('w', 'Ya hay una ' + V.texto(abierta.tipo).toLowerCase() + ' pendiente de aprobar sobre esta factura.') : '') +
        `<form class="card" data-submit="solicitar" novalidate style="max-width:820px">
          ${V.pestanas([['RECTIFICACION', 'Rectificar'], ['ANULACION', 'Anular'], ['INCOBRABLE', 'Declarar incobrable'], ['CANCELACION_DEUDA', 'Cancelar deuda']], tipo)}
          <p>${{ RECTIFICACION: 'Se emite una factura rectificativa con número propio, vinculada a la original, que no se modifica (BR-09, FR-45).', ANULACION: 'La factura queda anulada (solo si no tiene cobros).', INCOBRABLE: 'El saldo pendiente deja de reclamarse y se cierran los recordatorios.', CANCELACION_DEUDA: 'Se cancela la deuda pendiente por acuerdo con el cliente.' }[tipo]}</p>
          ${tipo === 'RECTIFICACION' ? '<div class="row">' + V.campo({ label: 'Concepto de la rectificación', name: 'concepto', value: 'Rectificación de ' + f.numero, cls: 'grow' }) + V.campo({ label: 'Importe sin IVA (negativo para abonar)', name: 'importe', value: '-' + f.baseImponible.formatear(), attrs: ' inputmode="decimal"' }) + '</div>' : ''}
          ${V.campo({ label: 'Motivo', name: 'motivo', type: 'textarea', req: true })}
          <p class="small">Si el total supera el umbral de importe alto, la operación queda pendiente de aprobación de otro Administrador (CU-14 FA-1).</p>
          <div class="btnbar end"><a class="btn" href="#/facturas/${f.id}">Cancelar</a><button class="btn dp" ${abierta ? 'disabled' : ''}>Solicitar</button></div></form>`;
    },
    acts: {
      tab(el) { V.ui.tipoOperacion = el.dataset.k; V.refrescar(); },
      solicitar(form) {
        V.limpiarErrores(form);
        const d = V.datos(form); const tipo = V.ui.tipoOperacion || 'RECTIFICACION';
        const lineas = tipo === 'RECTIFICACION' ? [{ concepto: d.concepto, cantidad: '1', precioUnitario: d.importe, porcentajeImpuesto: '21' }] : null;
        const r = V.ejecutar(() => V.F.facturacion.solicitarOperacion(V.actual.params.id, tipo, d.motivo, lineas), form);
        if (!r.ok) return;
        V.ui.tipoOperacion = null;
        const destino = r.valor.ejecutada && r.valor.resultado ? r.valor.resultado.id : V.actual.params.id;
        V.ir('#/facturas/' + destino);
        V.aviso(r.valor.ejecutada ? (r.valor.resultado ? 'Rectificativa ' + r.valor.resultado.numero + ' emitida.' : 'Operación realizada.') : 'Supera el umbral de importe alto: enviada a aprobación.');
      },
    },
  };

  V.ruta('#/facturas', 'facturas', 'UI-11');
  V.ruta('#/facturas/:id/borrador', 'borrador', 'UI-12');
  V.ruta('#/facturas/:id/emitir', 'emitir', 'UI-13');
  V.ruta('#/facturas/:id/operacion', 'operacion', 'UI-15');
  V.ruta('#/facturas/:id', 'detalleFactura', 'UI-14');
})();
