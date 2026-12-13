/* UI-16 Cobros y conciliación (CU-16, CU-17) · UI-17 Incidencias (CU-25, CU-19) · UI-19 Informes (CU-26) */
(function () {
  'use strict';
  const V = window.V;

  /* ============================================================ UI-16 */
  V.vistas.cobros = {
    menu: 'payments',
    render(p) {
      const filtro = V.ui.filtroCobros || 'pendientes';
      const l = V.F.cobros.listarMovimientos(filtro);
      const admin = V.usuario().rango > 1;
      const sel = p.id ? V.ejecutar(() => V.F.cobros.obtenerMovimiento(p.id)).valor : null;
      const lista = `<section class="card">${V.pestanas([['pendientes', 'Pendientes'], ['conciliados', 'Conciliados'], ['todos', 'Todos']], filtro, 'filtro', 'Movimientos')}
        ${V.tabla([{ h: 'Movimiento' }, { h: 'Importe', r: 1 }, { h: 'Estado' }],
          l.map(({ movimiento: m }) => `<tr class="${sel && sel.movimiento.id === m.id ? 'sel' : ''}"><td><a href="#/cobros/${m.id}">${V.dm(m.fecha)} · ${V.texto(m.fuente)}</a><div class="small">${V.esc(m.concepto)} · ${V.esc(m.referencia || 'sin referencia')}</div></td><td class="r nowrap">${V.din(m.importe)}${m.asignado.esPositivo() && m.disponible.esPositivo() ? '<div class="small">' + V.din(m.disponible) + ' sin asignar</div>' : ''}</td><td>${V.insignia(m.estado)}</td></tr>`), 'No hay movimientos.')}</section>`;
      let detalle = '<section class="card"><h2>Conciliación</h2><p class="small">Elige un movimiento para ver las facturas propuestas y asociarlo (SEC_06).</p></section>';
      if (sel) {
        const m = sel.movimiento;
        const asign = V.ui.asignacion && V.ui.asignacion.id === m.id ? V.ui.asignacion.filas : {};
        const busq = V.ui.busquedaConc || '';
        const candidatas = busq ? V.F.cobros.facturasConciliables(m.id, busq).map((x) => ({ ...x, motivos: [], importePropuesto: null })) : sel.propuestas;
        detalle = `<section class="card"><h2>${V.din(m.importe, true)} · ${V.texto(m.fuente)} · ${V.dmy(m.fecha)}</h2>
          <p>${V.esc(m.concepto)} · Referencia: <b>${V.esc(m.referencia || 'sin referencia')}</b> · ${V.insignia(m.estado)}</p>
          ${sel.conciliaciones.length ? '<h3>Asociado a</h3>' + V.tabla([{ h: 'Factura' }, { h: 'Importe', r: 1 }, { h: 'Cómo' }, { h: '' }], sel.conciliaciones.map(({ conciliacion: c, factura: f }) => `<tr><td>${V.enlaceFactura(f)}</td><td class="r">${V.din(c.importeAsignado)}</td><td>${c.revertida ? V.insignia('REVERTIDA') : c.regla ? 'Automática: ' + V.esc(c.regla) : 'Manual'}</td><td class="r">${c.revertida ? '' : '<button class="btn sm" data-act="revertir" data-id="' + c.id + '">Deshacer</button>'}</td></tr>`)) : ''}
          ${m.disponible.esPositivo() ? `<h3>Asociar ${V.din(m.disponible, true)} disponibles</h3>
            <div class="row">${V.campo({ label: 'Buscar otra factura', name: 'busqueda', type: 'search', value: busq, ph: 'Número o cliente', on: 'buscar', cls: 'grow' })}</div>
            ${V.tabla([{ h: '' }, { h: 'Factura y cliente' }, { h: 'Pendiente', r: 1 }, { h: 'Coincidencia' }, { h: 'Importe a asignar', r: 1 }],
              candidatas.map(({ factura: f, cliente: c, motivos, importePropuesto }) => `<tr><td><input type="checkbox" data-change="marcar" data-id="${f.id}" ${asign[f.id] !== undefined ? 'checked' : ''} aria-label="Asociar ${V.esc(f.numero)}"></td><td>${V.enlaceFactura(f)}<div class="small">${V.esc(c.nombreComercial)} · vence ${V.dm(f.fechaVencimiento)}</div></td><td class="r nowrap">${V.din(f.saldoPendiente)}</td><td class="small">${motivos.join(', ')}</td>
                <td class="r"><input class="num" name="imp-${f.id}" value="${V.esc(asign[f.id] !== undefined ? asign[f.id] : (importePropuesto || f.saldoPendiente).formatear())}" inputmode="decimal" data-input="importe" data-id="${f.id}" aria-label="Importe para ${V.esc(f.numero)}"></td></tr>`), 'No hay facturas pendientes que coincidan.')}
            ${V.campo({ label: 'Si sobra importe, dejar la diferencia pendiente de revisión (abre incidencia)', name: 'dejarDiferencia', type: 'switch', value: true })}
            <div class="btnbar end"><button class="btn p" data-act="asociar">Asociar cobro</button></div>` : ''}</section>`;
      }
      return V.cabecera('Cobros y conciliación', admin ? '<button class="btn p" data-act="consultar">Consultar pagos en Stripe y Revolut</button>' : '', '', 'Los pagos llegan de Stripe y Revolut a través de sus adaptadores (PD-01). Los que traen la referencia exacta se concilian solos.') +
        '<div class="split">' + lista + detalle + '</div>';
    },
    acts: {
      filtro(el) { V.ui.filtroCobros = el.dataset.k; V.refrescar(); },
      consultar() {
        const r = V.ejecutar(() => V.F.cobros.consultarPagos());
        if (!r.ok) return;
        const v = r.valor;
        V.refrescar();
        V.aviso(v.nuevos + ' pagos nuevos, ' + v.conciliados + ' conciliados automáticamente' + (v.duplicados ? ', ' + v.duplicados + ' duplicados ignorados' : '') + (v.errores.length ? '. Errores: ' + v.errores.join('; ') : '') + '.', v.errores.length ? 'err' : 'ok');
      },
      buscar(el) { V.ui.busquedaConc = el.value; clearTimeout(V._tf); V._tf = setTimeout(() => { V.refrescar(); const i = document.querySelector('[name=busqueda]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 250); },
      marcar(el) {
        const id = V.actual.params.id;
        if (!V.ui.asignacion || V.ui.asignacion.id !== id) V.ui.asignacion = { id, filas: {} };
        const inp = document.querySelector('[name="imp-' + el.dataset.id + '"]');
        if (el.checked) V.ui.asignacion.filas[el.dataset.id] = inp.value; else delete V.ui.asignacion.filas[el.dataset.id];
      },
      importe(el) { const a = V.ui.asignacion; if (a && a.filas[el.dataset.id] !== undefined) a.filas[el.dataset.id] = el.value; },
      asociar() {
        const a = V.ui.asignacion && V.ui.asignacion.id === V.actual.params.id ? V.ui.asignacion.filas : {};
        const lista = Object.entries(a).map(([idFactura, importe]) => ({ idFactura, importe }));
        const dejar = document.querySelector('[name=dejarDiferencia]').checked;
        if (V.resultado(() => V.F.cobros.asociar(V.actual.params.id, lista, dejar))) { V.ui.asignacion = null; V.ui.busquedaConc = ''; V.refrescar(); }
      },
      revertir(el) { V.confirmar({ titulo: 'Deshacer conciliación', texto: 'El importe vuelve a quedar disponible y la factura recupera su saldo (FR-22).', motivo: 'Motivo', ok: 'Deshacer', alAceptar: (m) => { V.resultado(() => V.F.cobros.revertirConciliacion(el.dataset.id, m)); V.refrescar(); } }); },
    },
  };

  /* ============================================================ UI-17 */
  V.vistas.incidencias = {
    menu: 'incidents',
    render(p) {
      const f = V.ui.filtroInc || { estado: 'abiertas' };
      const l = V.F.seguimiento.incidencias(f);
      const sel = p.id ? V.F.seguimiento.obtenerIncidencia(p.id) : null;
      const lista = `<section class="card">${V.pestanas([['abiertas', 'Abiertas'], ['', 'Todas'], ['mias', 'Asignadas a mí']], f.mias ? 'mias' : f.estado, 'filtro', 'Incidencias')}
        ${V.tabla([{ h: 'Incidencia' }, { h: 'Prioridad' }, { h: 'Estado' }], l.map(({ incidencia: i, cliente: c, responsable }) => `<tr class="${sel && sel.incidencia.id === i.id ? 'sel' : ''}"><td><a class="nowrap" href="#/incidencias/${i.id}">${V.esc(i.codigo)}</a> · ${V.texto(i.tipo)}<div class="small">${V.esc(c ? c.nombreComercial : '—')} · ${V.esc(responsable)} · ${V.dmy(i.fechaCreacion)}</div></td><td>${V.insignia(i.prioridad)}</td><td>${V.insignia(i.estado)}</td></tr>`), 'No hay incidencias.')}</section>`;
      let detalle = '<section class="card"><h2>Detalle</h2><p class="small">Elige una incidencia.</p></section>';
      if (sel) {
        const i = sel.incidencia;
        const cm = sel.comunicacion;
        detalle = `<section class="card"><h2>${V.esc(i.codigo)} · ${V.texto(i.tipo)}</h2>
          <p>${V.insignia(i.estado)} ${V.insignia(i.prioridad)} · Cliente: ${V.enlaceCliente(sel.cliente)} · Responsable: ${V.esc(sel.responsable)}</p>
          <p>${V.esc(i.descripcion)}</p>
          ${sel.factura ? '<p>Factura: ' + V.enlaceFactura(sel.factura) + '</p>' : ''}
          ${cm ? `<div class="card inset"><h3>Comunicación ${V.texto(cm.tipo).toLowerCase()} · ${V.esc(cm.numeroFactura || '')}</h3><p>${V.esc(cm.correoDestinatario)} · intento ${cm.numeroIntento} · ${V.insignia(cm.estado)}</p>
            ${i.abierta && ['REBOTADA', 'FALLIDA'].includes(cm.estado) ? '<button class="btn p" data-act="reenviar">Corregir destinatario y reenviar</button>' : ''}</div>` : ''}
          ${i.resolucion ? V.alerta('ok', 'Resolución: ' + V.esc(i.resolucion)) : ''}
          ${i.adjuntos.length ? '<p class="small">Adjuntos: ' + i.adjuntos.map(V.esc).join(', ') + '</p>' : ''}
          ${i.abierta ? `<div class="row wrap">${V.campo({ label: 'Responsable', name: 'responsable', type: 'select', value: i.idResponsable, options: sel.usuarios.map((u) => [u.id, u.nombre]), on: 'asignar' })}${V.campo({ label: 'Prioridad', name: 'prioridad', type: 'select', value: i.prioridad, options: [['ALTA', 'Alta'], ['MEDIA', 'Media'], ['BAJA', 'Baja']], on: 'prioridad' })}${V.campo({ label: 'Estado', name: 'estado', type: 'select', value: i.estado, options: [['ABIERTA', 'Abierta'], ['EN_CURSO', 'En curso']], on: 'estado' })}</div>
            <div class="btnbar"><button class="btn" data-act="adjuntar">Adjuntar archivo</button><button class="btn p" data-act="resolver">Resolver</button></div>` : ''}
          <h3>Comentarios internos</h3><p class="small">Solo los ve el equipo (BR-20). Menciona con ${V.esc(sel.usuarios.slice(0, 2).map((u) => u.alias).join(' o '))} para avisar a alguien.</p>
          <ol class="comments">${sel.comentarios.map(({ comentario: c, autor }) => '<li><b>' + V.esc(autor) + '</b> <time>' + V.dmyHm(c.fecha) + '</time><p>' + V.esc(c.texto) + '</p></li>').join('') || '<li class="small">Sin comentarios.</li>'}</ol>
          <form data-submit="comentar" class="row">${V.campo({ label: 'Nuevo comentario', name: 'texto', cls: 'grow' })}<button class="btn" style="margin-top:24px">Publicar</button></form></section>`;
      }
      return V.cabecera('Incidencias', '<button class="btn p" data-act="nueva">Nueva incidencia</button>') + '<div class="split">' + lista + detalle + '</div>';
    },
    acts: {
      filtro(el) { V.ui.filtroInc = el.dataset.k === 'mias' ? { mias: true } : { estado: el.dataset.k }; V.refrescar(); },
      reenviar() { const d = V.F.seguimiento.obtenerIncidencia(V.actual.params.id); V.dialogoReenvio(d.comunicacion.id, d.contactos); },
      asignar(el) { if (V.ejecutar(() => V.F.seguimiento.asignarIncidencia(V.actual.params.id, el.value)).ok) { V.refrescar(); V.aviso('Incidencia asignada.'); } },
      prioridad(el) { V.ejecutar(() => V.F.seguimiento.cambiarPrioridad(V.actual.params.id, el.value)); V.refrescar(); },
      estado(el) { V.ejecutar(() => V.F.seguimiento.cambiarEstadoIncidencia(V.actual.params.id, el.value)); V.refrescar(); },
      resolver() { V.confirmar({ titulo: 'Resolver incidencia', texto: 'Describe cómo se ha resuelto.', motivo: 'Resolución', ok: 'Resolver', alAceptar: (m) => { if (V.ejecutar(() => V.F.seguimiento.cambiarEstadoIncidencia(V.actual.params.id, 'RESUELTA', m)).ok) { V.refrescar(); V.aviso('Incidencia resuelta.'); } } }); },
      adjuntar() { V.dialogo({ titulo: 'Adjuntar archivo', cuerpo: '<input type="file" name="archivo" aria-label="Archivo">', pie: '<button class="btn" data-act="close">Cancelar</button><button class="btn p" data-act="ok">Adjuntar</button>', acts: { ok(b) { const f = b.closest('.modal').querySelector('[name=archivo]').files[0]; if (!f) return V.aviso('Elige un archivo.', 'err'); V.ejecutar(() => V.F.seguimiento.adjuntar(V.actual.params.id, f.name)); V.cerrarDialogo(); V.refrescar(); } } }); },
      comentar(form) { if (!form.texto.value.trim()) return V.errorCampo(form.texto, 'Escribe el comentario.'); const r = V.ejecutar(() => V.F.seguimiento.comentar(V.actual.params.id, form.texto.value), form); if (r.ok) { V.refrescar(); V.aviso(r.valor.idsMencionados.length ? 'Comentario publicado. Se ha avisado a ' + r.valor.idsMencionados.length + ' persona(s) mencionada(s).' : 'Comentario publicado.'); } },
      nueva() {
        const cs = V.F.clientes.buscarClientes({});
        V.dialogo({ titulo: 'Nueva incidencia', cuerpo: V.campo({ label: 'Tipo', name: 'tipo', type: 'select', options: [['COBRO', 'Cobro'], ['ENTREGA', 'Entrega'], ['FACTURACION', 'Facturación'], ['OTRA', 'Otra']] }) +
          V.campo({ label: 'Cliente', name: 'idCliente', type: 'select', options: [['', 'Sin cliente']].concat(cs.map((x) => [x.cliente.id, x.cliente.nombreComercial])) }) + V.campo({ label: 'Prioridad', name: 'prioridad', type: 'select', value: 'MEDIA', options: [['ALTA', 'Alta'], ['MEDIA', 'Media'], ['BAJA', 'Baja']] }) + V.campo({ label: 'Descripción', name: 'descripcion', type: 'textarea', req: true }),
          pie: '<button class="btn" data-act="close">Cancelar</button><button class="btn p" data-act="ok">Crear</button>',
          acts: { ok(b) { const m = b.closest('.modal'); const r = V.ejecutar(() => V.F.seguimiento.crearIncidencia(V.datos(m)), m); if (r.ok) { V.cerrarDialogo(); V.ir('#/incidencias/' + r.valor.id); V.aviso('Incidencia ' + r.valor.codigo + ' creada.'); } } } });
      },
    },
  };

  /* ============================================================ UI-19 */
  V.vistas.informes = {
    menu: 'reports',
    render() {
      const op = V.F.clientes.opcionesFiltro();
      const cs = V.F.clientes.buscarClientes({});
      const f = V.ui.filtroInforme || {};
      const ultimo = V.ui.informe ? V.ejecutar(() => V.F.seguimiento.obtenerInforme(V.ui.informe)).valor : null;
      const generados = V.F.seguimiento.informesGenerados();
      const admin = V.usuario().rango > 1;
      return V.cabecera('Informes', '', '', 'Facturación y cobros con los filtros de FR-25. Solo incluye los clientes que puedes ver.') +
        `<form class="card filters" data-submit="generar" novalidate><div class="row wrap">
          ${V.campo({ label: 'Desde', name: 'desde', type: 'date', value: f.desde || '' })}${V.campo({ label: 'Hasta', name: 'hasta', type: 'date', value: f.hasta || '' })}
          ${V.campo({ label: 'Cliente', name: 'idCliente', type: 'select', value: f.idCliente || '', options: [['', 'Todos']].concat(cs.map((x) => [x.cliente.id, x.cliente.nombreComercial])) })}
          ${admin ? V.campo({ label: 'Responsable', name: 'idResponsable', type: 'select', value: f.idResponsable || '', options: [['', 'Todos']].concat(op.responsables.map((r) => [r.id, r.nombre])) }) : ''}
          ${V.campo({ label: 'Sector', name: 'sector', type: 'select', value: f.sector || '', options: [['', 'Todos']].concat(op.sectores) })}
          ${V.campo({ label: 'Estado', name: 'estado', type: 'select', value: f.estado || '', options: [['', 'Todos'], ['ENVIADA', 'Enviada'], ['VENCIDA', 'Vencida'], ['PAGADA', 'Pagada'], ['PARCIALMENTE_CONCILIADA', 'Cobro parcial']] })}
          ${V.campo({ label: 'Tipo', name: 'tipo', type: 'select', value: f.tipo || '', options: [['', 'Todos'], ['RECURRENTE', 'Recurrente'], ['PUNTUAL', 'Puntual'], ['RECTIFICATIVA', 'Rectificativa']] })}
          ${V.campo({ label: 'Centro de coste', name: 'idCentroCoste', type: 'select', value: f.idCentroCoste || '', options: [['', 'Todos']].concat(op.centros.map((c) => [c.id, c.nombre])) })}
        </div><div class="btnbar end"><button class="btn p">Generar informe</button></div></form>
        ${ultimo ? `<section class="card"><h2>Resultado · ${ultimo.filas.length} facturas</h2>
          <div class="kpis">${Object.entries(ultimo.resumen).map(([m, r]) => V.kpi('Facturado (' + m + ')', V.din(r.facturado, true), r.facturas + ' facturas') + V.kpi('Cobrado', V.din(r.cobrado, true)) + V.kpi('Pendiente', V.din(r.pendiente, true))).join('')}</div>
          ${V.tabla(ultimo.columnas.map((h, i) => ({ h, r: i >= 8 })), ultimo.filas.slice(0, 50).map((r) => '<tr>' + r.map((c, i) => '<td' + (i >= 8 ? ' class="r nowrap"' : '') + '>' + V.esc(V.textoEstado(c)) + '</td>').join('') + '</tr>'), 'Sin resultados.')}
          <div class="btnbar end"><button class="btn p" data-act="exportar" data-id="${ultimo.id}">${V.icono('download')} Exportar CSV</button></div></section>` : ''}
        <section class="card"><h2>Informes generados</h2><p class="small">Cada informe se conserva hasta su fecha de caducidad (parámetro de UI-28); después hay que regenerarlo (FR-37).</p>
          ${V.tabla([{ h: 'Generado' }, { h: 'Filas' }, { h: 'Caduca' }, { h: 'Estado' }, { h: '' }], generados.map(({ informe: i, caducado }) => `<tr><td>${V.dmyHm(i.fechaGeneracion)}</td><td>${i.filas.length}</td><td>${V.dmy(i.fechaCaducidad)}</td><td>${V.insignia(caducado ? 'CADUCADO' : 'COMPLETADO')}</td><td class="r">${caducado ? '<button class="btn sm" data-act="regenerar" data-id="' + i.id + '">Regenerar</button>' : '<button class="btn sm" data-act="exportar" data-id="' + i.id + '">Exportar</button>'}</td></tr>`), 'Todavía no has generado informes.')}</section>`;
    },
    acts: {
      generar(form) { V.limpiarErrores(form); const f = V.datos(form); V.ui.filtroInforme = f; const r = V.ejecutar(() => V.F.seguimiento.generarInforme(f), form); if (r.ok) { V.ui.informe = r.valor.id; V.refrescar(); V.aviso('Informe generado.'); } },
      exportar(el) { const r = V.ejecutar(() => V.F.seguimiento.exportarInforme(el.dataset.id)); if (r.ok) V.descargar('informe_facturacion.csv', r.valor, 'text/csv;charset=utf-8'); },
      regenerar(el) { const r = V.ejecutar(() => V.F.seguimiento.regenerarInforme(el.dataset.id)); if (r.ok) { V.ui.informe = r.valor.id; V.refrescar(); } },
    },
  };

  V.ruta('#/cobros', 'cobros', 'UI-16');
  V.ruta('#/cobros/:id', 'cobros', 'UI-16');
  V.ruta('#/incidencias', 'incidencias', 'UI-17');
  V.ruta('#/incidencias/:id', 'incidencias', 'UI-17');
  V.ruta('#/informes', 'informes', 'UI-19');
})();
