/* UI-04 Clientes · UI-05 Ficha · UI-06 Alta y edición · UI-07 Importar CSV · UI-08 Baja o pausa · UI-09 Solicitar descuento */
(function () {
  'use strict';
  const V = window.V;
  const ESTADO_COBRO = { AL_DIA: 'Al día', PENDIENTE: 'Pendiente', IMPAGADA: 'Impagada' };
  const EXCEPCIONES = [['', 'Ninguna (prorrateo estándar)'], ['SIN_PRORRATEO', 'Sin prorrateo: no se cobra el mes de alta'], ['PRIMER_MES_GRATIS', 'Primer mes gratis'], ['INICIO_FUTURO', 'Inicio en fecha futura']];

  /* ============================================================ UI-04 */
  V.vistas.clientes = {
    render() {
      const f = (V.ui.filtroClientes = V.ui.filtroClientes || {});
      const l = V.F.clientes.buscarClientes(f);
      const op = V.F.clientes.opcionesFiltro();
      const guardados = V.F.clientes.filtrosGuardados();
      const admin = V.usuario().rango > 1;
      return V.cabecera('Clientes', '<a class="btn" href="#/clientes/importar">Importar CSV</a><a class="btn p" href="#/clientes/nuevo">Nuevo cliente</a>') +
        `<form class="card filters" data-submit="nada">
          <div class="row wrap">
            ${V.campo({ label: 'Buscar', name: 'texto', type: 'search', value: f.texto || '', ph: 'Nombre, NIF, contacto o nº de factura', on: 'filtrar', cls: 'grow' })}
            ${V.campo({ label: 'Sector', name: 'sector', type: 'select', value: f.sector || '', options: [['', 'Todos']].concat(op.sectores), on: 'filtrar' })}
            ${V.campo({ label: 'Etiqueta', name: 'etiqueta', type: 'select', value: f.etiqueta || '', options: [['', 'Todas']].concat(op.etiquetas), on: 'filtrar' })}
            ${V.campo({ label: 'Estado de cobro', name: 'estadoCobro', type: 'select', value: f.estadoCobro || '', options: [['', 'Todos'], ['AL_DIA', 'Al día'], ['PENDIENTE', 'Pendiente'], ['IMPAGADA', 'Impagada']], on: 'filtrar' })}
            ${admin ? V.campo({ label: 'Responsable', name: 'idResponsable', type: 'select', value: f.idResponsable || '', options: [['', 'Todos']].concat(op.responsables.map((r) => [r.id, r.nombre])), on: 'filtrar' }) : ''}
            ${V.campo({ label: 'Solo favoritos', name: 'soloFavoritos', type: 'switch', value: f.soloFavoritos, on: 'filtrar' })}
          </div>
          <div class="toolbar"><span class="small">${l.length} clientes${admin ? '' : ' asignados a ti'}</span>
            <span class="toolbar-r">${guardados.map((g) => '<button type="button" class="chip" data-act="aplicarFiltro" data-id="' + g.id + '">' + V.esc(g.nombre) + '</button><button type="button" class="iconbtn sm" data-act="borrarFiltro" data-id="' + g.id + '" aria-label="Borrar filtro ' + V.esc(g.nombre) + '">' + V.icono('close') + '</button>').join('')}
            <button type="button" class="btn sm l" data-act="guardarFiltro">Guardar filtro</button></span></div>
        </form>
        <div class="card">${V.tabla([{ h: '★' }, { h: 'Cliente' }, { h: 'NIF' }, { h: 'Responsable' }, { h: 'Etiquetas' }, { h: 'Pendiente', r: 1 }, { h: 'Cobro' }, { h: 'Estado' }],
          l.map(({ cliente: c, responsable, favorito, pendiente, estadoCobro }) => `<tr>
            <td><button class="star ${favorito ? 'on' : ''}" data-act="favorito" data-id="${c.id}" aria-pressed="${favorito}" aria-label="Favorito">${V.icono('star')}</button></td>
            <td>${V.enlaceCliente(c)}<div class="small">${V.esc(c.razonSocial)}</div></td><td class="nowrap">${V.esc(c.identificadorFiscal || 'sin NIF')}</td><td>${V.esc(responsable)}</td>
            <td>${c.etiquetas.map(V.etiqueta).join(' ')}</td><td class="r nowrap">${V.din(pendiente)}</td>
            <td>${V.insignia(estadoCobro === 'AL_DIA' ? 'PAGADA' : estadoCobro === 'IMPAGADA' ? 'VENCIDA' : 'PENDIENTE').replace(/>[^<]+</, '>' + ESTADO_COBRO[estadoCobro] + '<')}</td><td>${V.insignia(c.estado)}</td></tr>`), 'No hay clientes con esos filtros.')}</div>`;
    },
    acts: {
      nada() {},
      filtrar(el) {
        const d = V.datos(el.closest('form'));
        V.ui.filtroClientes = { ...d, soloFavoritos: d.soloFavoritos };
        clearTimeout(V._tf); V._tf = setTimeout(() => { V.refrescar(); const i = document.querySelector('[name=' + el.name + ']'); if (i) { i.focus(); if (i.setSelectionRange && i.type === 'search') i.setSelectionRange(i.value.length, i.value.length); } }, el.type === 'search' ? 250 : 0);
      },
      favorito(el) { const r = V.ejecutar(() => V.F.clientes.alternarFavorito(el.dataset.id)); if (r.ok) V.refrescar(); },
      guardarFiltro() {
        V.dialogo({ titulo: 'Guardar filtro', cuerpo: V.campo({ label: 'Nombre del filtro', name: 'nombre', req: true }), pie: '<button class="btn" data-act="close">Cancelar</button><button class="btn p" data-act="ok">Guardar</button>',
          acts: { ok(b) { const m = b.closest('.modal'); if (V.ejecutar(() => V.F.clientes.guardarFiltro(m.querySelector('[name=nombre]').value, V.ui.filtroClientes), m).ok) { V.cerrarDialogo(); V.refrescar(); V.aviso('Filtro guardado.'); } } } });
      },
      aplicarFiltro(el) { const g = V.F.clientes.filtrosGuardados().find((x) => x.id === el.dataset.id); V.ui.filtroClientes = { ...g.criterios }; V.refrescar(); },
      borrarFiltro(el) { V.F.clientes.borrarFiltro(el.dataset.id); V.refrescar(); },
    },
  };

  /* ============================================================ UI-05 */
  V.vistas.ficha = {
    menu: 'clients',
    render(p) {
      const d = V.F.clientes.obtenerFicha(p.id);
      const c = d.cliente;
      const pest = V.ui.pestFicha || 'resumen';
      const sub = [V.esc(c.razonSocial), V.esc(c.identificadorFiscal || 'sin NIF'), 'Responsable: ' + V.esc(d.responsable ? d.responsable.nombre : '—'), V.insignia(c.estado)].concat(c.etiquetas.map(V.etiqueta)).join(' · ');
      let cuerpo = '';
      if (pest === 'resumen') {
        cuerpo = `<div class="kpis">${V.kpi('Pendiente de cobro', V.din(d.pendiente, true))}${V.kpi('Vencido', V.din(d.vencido, true), '', d.vencido.esPositivo() ? 'bad' : '')}${V.kpi('Facturas', d.facturas.length)}${V.kpi('Incidencias abiertas', d.incidencias.filter((i) => i.abierta).length)}</div>
          ${c.datosFiscalesIncompletos ? V.alerta('w', 'Datos fiscales incompletos: no se podrá emitir ninguna factura hasta completarlos (CU-12 FE-1). <a href="#/clientes/' + c.id + '/editar">Completar datos</a>') : ''}
          ${d.duplicado ? V.alerta('w', 'Posible duplicado: ' + V.esc(d.duplicado.nombreComercial) + ' tiene el mismo NIF (FR-27). No se fusionan automáticamente.') : ''}
          <div class="grid2"><section class="card"><h2>Suscripciones</h2>${V.tabla([{ h: 'Plan' }, { h: 'Mensualidad', r: 1 }, { h: 'Inicio' }, { h: 'Estado' }, { h: '' }],
            d.suscripciones.map(({ suscripcion: s, resumen }) => `<tr><td>${V.esc(s.plan)}${resumen ? '<div class="small">' + V.esc(resumen) + '</div>' : ''}</td><td class="r nowrap">${V.din(s.precioVigente, true)}</td><td>${V.dmy(s.fechaInicio)}</td><td>${V.insignia(s.estado)}</td>
              <td class="r nowrap"><a class="btn sm" href="#/clientes/${c.id}/baja-pausa?s=${s.id}">Baja o pausa</a> <a class="btn sm" href="#/clientes/${c.id}/descuento?s=${s.id}">Descuento</a>${d.puede.revisarTarifa ? ' <button class="btn sm" data-act="revisarTarifa" data-id="' + s.id + '">Revisar tarifa</button>' : ''}</td></tr>`), 'Sin suscripciones.')}</section>
          <section class="card"><h2>Datos fiscales y de facturación</h2><dl class="dl">
            <dt>Razón social</dt><dd>${V.esc(c.razonSocial)}</dd><dt>NIF</dt><dd>${V.esc(c.identificadorFiscal || '—')}</dd><dt>Domicilio fiscal</dt><dd>${V.esc(c.domicilioFiscal || '—')}</dd>
            <dt>País y moneda</dt><dd>${V.esc(c.pais)} · ${c.moneda}</dd><dt>Idioma</dt><dd>${c.idioma}</dd><dt>Vencimiento pactado</dt><dd>${c.vencimientoPactadoDias ? c.vencimientoPactadoDias + ' días' : 'General'}</dd>
            <dt>Centro de coste</dt><dd>${V.esc(d.centroCoste ? d.centroCoste.nombre : '—')}</dd><dt>Documento firmado</dt><dd>${V.esc(c.documentoFirmado || '—')}</dd></dl></section></div>
          ${d.excepciones.length ? '<section class="card"><h2>Excepciones comerciales</h2>' + V.tabla([{ h: 'Tipo' }, { h: 'Estado' }, { h: 'Solicitada por' }, { h: 'Decidida por' }], d.excepciones.map((x) => '<tr><td>' + V.texto(x.excepcion.tipo) + (x.excepcion.motivoRechazo ? '<div class="small">' + V.esc(x.excepcion.motivoRechazo) + '</div>' : '') + '</td><td>' + V.insignia(x.estado) + '</td><td>' + V.esc(x.solicitante) + '</td><td>' + V.esc(x.aprobador || (x.excepcion.efectoEconomico ? '—' : 'No necesita aprobación')) + '</td></tr>')) + '</section>' : ''}
          ${d.descuentos.length ? '<section class="card"><h2>Descuentos</h2>' + V.tabla([{ h: 'Descuento' }, { h: 'Vigencia' }, { h: 'Motivo' }, { h: 'Estado' }], d.descuentos.map((x) => '<tr><td>' + V.esc(x.descripcion()) + '</td><td>' + V.dmy(x.fechaVigencia) + (x.fechaFin ? ' – ' + V.dmy(x.fechaFin) : '') + '</td><td>' + V.esc(x.motivo) + (x.condicion ? '<div class="small">Condición: ' + V.esc(x.condicion) + '</div>' : '') + '</td><td>' + V.insignia(x.estado) + '</td></tr>')) + '</section>' : ''}`;
      } else if (pest === 'facturas') {
        cuerpo = '<div class="toolbar"><span class="toolbar-r"><button class="btn p" data-act="nuevaFactura">Nueva factura puntual</button></span></div><div class="card">' + V.tabla([{ h: 'Número' }, { h: 'Tipo' }, { h: 'Emisión' }, { h: 'Vence' }, { h: 'Total', r: 1 }, { h: 'Pendiente', r: 1 }, { h: 'Estado' }],
          d.facturas.map(({ factura: f, estado }) => `<tr><td>${V.enlaceFactura(f)}</td><td>${V.texto(f.tipo)}</td><td>${V.dmy(f.fechaEmision)}</td><td>${V.dmy(f.fechaVencimiento)}</td><td class="r nowrap">${V.din(f.total)}</td><td class="r nowrap">${f.estaPendienteDeCobro() ? V.din(f.saldoPendiente) : '—'}</td><td>${V.insignia(estado)}</td></tr>`), 'Sin facturas.') + '</div>';
      } else if (pest === 'contactos') {
        cuerpo = '<div class="toolbar"><span class="toolbar-r"><button class="btn p" data-act="nuevoContacto">Añadir contacto</button></span></div><div class="card">' + V.tabla([{ h: 'Nombre' }, { h: 'Correo' }, { h: 'Tipos' }, { h: 'Idioma' }, { h: 'WhatsApp' }, { h: 'Estado' }, { h: '' }],
          c.contactos.map((x) => `<tr><td>${V.esc(x.nombre)}</td><td>${V.esc(x.correo)}</td><td>${x.tipos.map((t) => V.etiqueta(V.texto(t))).join(' ')}</td><td>${x.idioma}</td><td>${x.consentimientoWhatsApp ? 'Sí' : 'No'}</td><td>${V.insignia(x.activo ? 'ACTIVO' : 'DESACTIVADO')}</td><td class="r">${x.activo ? '<button class="btn sm" data-act="desactivarContacto" data-id="' + x.id + '">Desactivar</button>' : ''}</td></tr>`)) + '</div>';
      } else if (pest === 'tareas') {
        cuerpo = `<form class="card row wrap" data-submit="nuevaTarea">${V.campo({ label: 'Nueva tarea', name: 'descripcion', cls: 'grow', req: true })}${V.campo({ label: 'Fecha', name: 'fechaPrevista', type: 'date', value: V.F.sesion.fechaTrabajo(), req: true })}<button class="btn p" style="margin-top:24px">Añadir</button></form>
          <div class="card">${V.tabla([{ h: 'Tarea' }, { h: 'Fecha' }, { h: 'Estado' }, { h: '' }], c.tareas.map((t) => `<tr><td>${V.esc(t.descripcion)}</td><td>${V.dmy(t.fechaPrevista)}</td><td>${V.insignia(t.estado)}</td><td class="r">${t.estado === 'PENDIENTE' ? '<button class="btn sm" data-act="completarTarea" data-id="' + t.id + '">Completar</button>' : ''}</td></tr>`), 'Sin tareas.')}</div>`;
      } else {
        cuerpo = '<div class="card"><ol class="timeline">' + c.lineaTemporal.map((e) => '<li><time>' + V.dmy(e.fecha) + '</time> ' + V.esc(e.texto) + '</li>').join('') + '</ol></div>';
      }
      return V.cabecera(V.esc(c.nombreComercial), `<button class="btn" data-act="favorito">${V.icono('star')} ${d.favorito ? 'Quitar de favoritos' : 'Favorito'}</button><button class="btn" data-act="etiquetar">Etiquetas</button><a class="btn" href="#/clientes/${c.id}/editar">Editar</a><button class="btn p" data-act="nuevaFactura">Nueva factura</button>`, '<a href="#/clientes">Clientes</a> / ' + V.esc(c.nombreComercial), sub) +
        V.pestanas([['resumen', 'Resumen'], ['facturas', 'Facturas', d.facturas.length], ['contactos', 'Contactos', c.contactos.filter((x) => x.activo).length], ['tareas', 'Tareas', c.tareas.filter((t) => t.estado === 'PENDIENTE').length], ['historial', 'Línea temporal']], pest) + cuerpo;
    },
    acts: {
      tab(el) { V.ui.pestFicha = el.dataset.k; V.refrescar(); },
      favorito() { if (V.ejecutar(() => V.F.clientes.alternarFavorito(V.actual.params.id)).ok) V.refrescar(); },
      nuevaFactura() { const r = V.ejecutar(() => V.F.facturacion.crearBorrador(V.actual.params.id)); if (r.ok) V.ir('#/facturas/' + r.valor.id + '/borrador'); },
      etiquetar() {
        const c = V.F.clientes.obtenerFicha(V.actual.params.id).cliente;
        V.dialogo({ titulo: 'Etiquetas de ' + V.esc(c.nombreComercial),
          cuerpo: '<p>' + (c.etiquetas.map((t) => '<span class="tag">' + V.esc(t) + ' <button class="iconbtn sm" data-act="quitar" data-t="' + V.esc(t) + '" aria-label="Quitar ' + V.esc(t) + '">' + V.icono('close') + '</button></span>').join(' ') || 'Sin etiquetas.') + '</p>' + V.campo({ label: 'Nueva etiqueta', name: 'etiqueta' }),
          pie: '<button class="btn" data-act="close">Cerrar</button><button class="btn p" data-act="anadir">Añadir</button>',
          acts: {
            quitar(b) { V.F.clientes.quitarEtiqueta(c.id, b.dataset.t); V.cerrarDialogo(); V.refrescar(); V.vistas.ficha.acts.etiquetar(); },
            anadir(b) { const m = b.closest('.modal'); if (V.ejecutar(() => V.F.clientes.etiquetar(c.id, m.querySelector('[name=etiqueta]').value), m).ok) { V.cerrarDialogo(); V.refrescar(); V.aviso('Etiqueta añadida.'); } },
          } });
      },
      nuevoContacto() {
        V.dialogo({ titulo: 'Añadir contacto', cuerpo: V.campo({ label: 'Nombre', name: 'nombre', req: true }) + V.campo({ label: 'Correo', name: 'correo', type: 'email', req: true }) + V.campo({ label: 'Idioma', name: 'idioma', type: 'select', options: [['es', 'Español'], ['en', 'Inglés']] }) + V.campo({ label: 'Tipo', name: 'tipo', type: 'select', options: [['FACTURACION', 'Facturación'], ['IMPAGOS', 'Impagos'], ['CONTRATACION', 'Contratación']] }) + V.campo({ label: 'Acepta avisos por WhatsApp', name: 'whatsapp', type: 'switch' }),
          pie: '<button class="btn" data-act="close">Cancelar</button><button class="btn p" data-act="ok">Añadir</button>',
          acts: { ok(b) { const m = b.closest('.modal'); const d = V.datos(m); if (V.ejecutar(() => V.F.clientes.agregarContacto(V.actual.params.id, { ...d, tipos: [d.tipo] }), m).ok) { V.cerrarDialogo(); V.refrescar(); V.aviso('Contacto añadido.'); } } } });
      },
      desactivarContacto(el) { V.confirmar({ titulo: 'Desactivar contacto', texto: 'El contacto deja de recibir comunicaciones, pero se conserva en el histórico (BR-19).', ok: 'Desactivar', alAceptar: () => { if (V.ejecutar(() => V.F.clientes.desactivarContacto(V.actual.params.id, el.dataset.id)).ok) V.refrescar(); } }); },
      nuevaTarea(form) { V.limpiarErrores(form); const d = V.datos(form); if (V.ejecutar(() => V.F.clientes.agregarTarea(V.actual.params.id, d.descripcion, d.fechaPrevista), form).ok) { V.refrescar(); V.aviso('Tarea añadida.'); } },
      completarTarea(el) { if (V.ejecutar(() => V.F.clientes.completarTarea(V.actual.params.id, el.dataset.id)).ok) V.refrescar(); },
      revisarTarifa(el) {
        V.dialogo({ titulo: 'Revisión de tarifa anual (CU-06)', cuerpo: V.campo({ label: 'Facturación anual verificada del cliente (EUR)', name: 'facturacionAnual', req: true, on: 'proponer', attrs: ' inputmode="decimal"' }) + '<div id="propuesta" class="small"></div>',
          pie: '<button class="btn" data-act="close">Cancelar</button><button class="btn p" data-act="ok">Enviar a aprobación</button>',
          acts: {
            proponer(i) { const r = V.ejecutar(() => V.F.clientes.proponerRevisionTarifa(el.dataset.id, i.value)); const box = i.closest('.modal').querySelector('#propuesta'); box.innerHTML = r.ok && r.valor.rango ? 'Rango aplicable: <b>' + V.din(r.valor.precioAnterior, true) + ' → ' + V.din(r.valor.precioNuevo, true) + '</b>/mes. El cambio necesita la aprobación de otro Administrador.' : 'Sin rango aplicable.'; },
            ok(b) { const m = b.closest('.modal'); if (V.ejecutar(() => V.F.clientes.crearRevisionTarifa(el.dataset.id, m.querySelector('[name=facturacionAnual]').value), m).ok) { V.cerrarDialogo(); V.refrescar(); V.aviso('Revisión enviada a aprobación.'); } },
          } });
      },
    },
  };

  /* ============================================================ UI-06 */
  V.vistas.formCliente = {
    menu: 'clients',
    render(p) {
      const edicion = !!p.id;
      const c = edicion ? V.F.clientes.obtenerFicha(p.id).cliente : null;
      const op = V.F.clientes.opcionesFiltro();
      const admin = V.usuario().rango > 1;
      const v = (k, def = '') => (c ? c[k] ?? def : def);
      const titulo = edicion ? 'Editar ' + V.esc(c.nombreComercial) : 'Nuevo cliente';
      return V.cabecera(titulo, '', '<a href="#/clientes">Clientes</a> / ' + titulo) + `<form class="grid2 form-cliente" data-submit="guardar" novalidate>
        <section class="card"><h2>Datos del cliente</h2>
          ${V.campo({ label: 'Nombre comercial', name: 'nombreComercial', value: v('nombreComercial'), req: true })}
          ${V.campo({ label: 'Razón social', name: 'razonSocial', value: v('razonSocial'), req: true })}
          ${V.campo({ label: 'NIF / identificador fiscal', name: 'identificadorFiscal', value: v('identificadorFiscal'), hint: 'Si falta, el cliente se guarda pero no se podrá facturar (CU-01 FA-2).', on: 'previa' })}
          ${V.campo({ label: 'Domicilio fiscal', name: 'domicilioFiscal', value: v('domicilioFiscal') })}
          <div class="row">${V.campo({ label: 'País', name: 'pais', value: v('pais', 'España'), cls: 'grow' })}${V.campo({ label: 'Moneda', name: 'moneda', type: 'select', value: v('moneda', 'EUR'), options: ['EUR', 'USD', 'GBP'] })}${V.campo({ label: 'Idioma', name: 'idioma', type: 'select', value: v('idioma', 'es'), options: [['es', 'Español'], ['en', 'Inglés']] })}</div>
          <div class="row">${V.campo({ label: 'Sector', name: 'sector', value: v('sector'), cls: 'grow' })}${V.campo({ label: 'Vencimiento pactado (días)', name: 'vencimientoPactadoDias', type: 'number', value: v('vencimientoPactadoDias') || '', attrs: ' min="1" max="180"' })}</div>
          ${V.campo({ label: 'Etiquetas (separadas por comas)', name: 'etiquetas', value: c ? c.etiquetas.join(', ') : '' })}
          ${V.campo({ label: 'Centro de coste', name: 'idCentroCoste', type: 'select', value: v('idCentroCoste'), options: [['', 'Sin asignar']].concat(op.centros.map((x) => [x.id, x.nombre])) })}
          ${admin && !edicion ? V.campo({ label: 'Responsable', name: 'idResponsable', type: 'select', value: V.usuario().id, options: op.responsables.map((r) => [r.id, r.nombre + ' (' + r.rol + ')']) }) : ''}
          ${V.campo({ label: 'Documento firmado', name: 'documentoFirmado', value: v('documentoFirmado'), ph: 'contrato.pdf' })}
        </section>
        ${edicion ? '' : `<section class="card"><h2>Contacto de facturación</h2>
          ${V.campo({ label: 'Nombre', name: 'nombreContacto', req: true })}${V.campo({ label: 'Correo', name: 'correoContacto', type: 'email', req: true })}${V.campo({ label: 'Acepta avisos por WhatsApp', name: 'whatsapp', type: 'switch' })}
          <h2>Suscripción</h2>
          <div class="row">${V.campo({ label: 'Plan', name: 'plan', ph: 'Plan Pro', on: 'previa', cls: 'grow' })}${V.campo({ label: 'Precio mensual (sin IVA)', name: 'precioVigente', ph: '1.000,00', on: 'previa', attrs: ' inputmode="decimal"' })}</div>
          ${V.campo({ label: 'Fecha de alta', name: 'fechaInicio', type: 'date', value: V.F.sesion.fechaTrabajo(), on: 'previa' })}
          ${V.campo({ label: 'Excepción comercial', name: 'excepcion', type: 'select', options: EXCEPCIONES, on: 'previa', hint: 'Las excepciones con efecto económico necesitan la aprobación de un Administrador (CU-01 FA-4).' })}
          <div id="futura" hidden>${V.campo({ label: 'Fecha de inicio futura', name: 'fechaInicioFutura', type: 'date', on: 'previa' })}</div>
          <div id="previa" class="calc" aria-live="polite"></div></section>`}
        <div class="btnbar end span2"><a class="btn" href="${edicion ? '#/clientes/' + c.id : '#/clientes'}">Cancelar</a><button class="btn p" type="submit">${edicion ? 'Guardar cambios' : 'Dar de alta'}</button></div>
      </form>`;
    },
    mount(raiz) { if (!V.actual.params.id) V.vistas.formCliente.acts.previa(raiz.querySelector('[name=plan]')); },
    acts: {
      /** Vista previa del primer periodo: el cálculo lo hace la Strategy (PD-08) a través de la fachada. */
      previa(el) {
        const form = el.closest('form');
        const d = V.datos(form);
        form.querySelector('#futura').hidden = d.excepcion !== 'INICIO_FUTURO';
        const r = V.ejecutar(() => V.F.clientes.previsualizarAlta(d));
        const box = form.querySelector('#previa');
        if (!r.ok) return;
        const { calculo: k, duplicado } = r.valor;
        let html = duplicado ? V.alerta('w', 'Ya existe <a href="#/clientes/' + duplicado.id + '">' + V.esc(duplicado.nombre) + '</a> con el mismo NIF (FR-27).') : '';
        if (k) {
          html += `<h3>Primer periodo · ${V.esc(k.nombrePeriodo)}</h3><p>Prorrateo estándar: ${V.din(k.mensualidad, true)} × ${k.dias}/${k.diasMes} días = <b>${V.din(k.estandar, true)}</b> (sin IVA).</p>`;
          if (k.conExcepcion) html += `<p>Con «${V.esc(k.nombreExcepcion.toLowerCase())}»: <b>${V.din(k.conExcepcion, true)}</b> en ${V.esc(k.nombrePeriodo)}; desde ${V.esc(k.siguiente)}, ${V.din(k.mensualidad, true)}/mes. Mientras no se apruebe, se factura con el prorrateo estándar.</p>`;
          else html += `<p class="small">Desde ${V.esc(k.siguiente)}: ${V.din(k.mensualidad, true)}/mes.</p>`;
        }
        box.innerHTML = html;
      },
      guardar(form) {
        V.limpiarErrores(form);
        const d = V.datos(form);
        const id = V.actual.params.id;
        const r = V.ejecutar(() => (id ? V.F.clientes.editarCliente(id, d) : V.F.clientes.darDeAltaCliente(d)), form);
        if (!r.ok) return;
        V.ir('#/clientes/' + r.valor.id);
        V.aviso(id ? 'Cambios guardados.' : 'Cliente dado de alta.' + (r.valor.datosFiscalesIncompletos ? ' Faltan datos fiscales: no se podrá facturar hasta completarlos.' : ''));
      },
    },
  };

  /* ============================================================ UI-07 */
  V.vistas.importar = {
    menu: 'clients',
    render() {
      const id = V.ui.importacion;
      const imp = id ? V.ejecutar(() => V.F.clientes.obtenerImportacion(id)).valor : null;
      const cab = V.cabecera('Importar clientes desde CSV', '', '<a href="#/clientes">Clientes</a> / Importar CSV');
      if (!imp || imp.estado === 'CANCELADA') {
        return cab + `<section class="card" style="max-width:760px"><h2>1. Elige el archivo</h2>
          <p>Columnas: <code>nombreComercial; razonSocial; identificadorFiscal; domicilioFiscal; pais; moneda; nombreContacto; correoContacto</code>. Separador «;» o «,».</p>
          <input type="file" accept=".csv,text/csv" data-change="archivo" aria-label="Archivo CSV">
          <p class="small">También puedes <button class="btn sm l" data-act="ejemplo">probar con un archivo de ejemplo</button>.</p></section>`;
      }
      const resumen = imp.filas.reduce((a, f) => ((a[f.estado] = (a[f.estado] || 0) + 1), a), {});
      if (imp.estado === 'CONFIRMADA') {
        return cab + `<section class="card" style="max-width:760px"><h2>Importación completada</h2>${V.alerta('ok', imp.creados + ' clientes creados, ' + imp.actualizados + ' actualizados y ' + imp.rechazados + ' filas rechazadas.')}<div class="btnbar"><a class="btn p" href="#/clientes">Ver clientes</a><button class="btn" data-act="otra">Importar otro archivo</button></div></section>`;
      }
      return cab + `<section class="card"><h2>2. Revisa las filas · ${V.esc(imp.nombreArchivo)}</h2>
        <p class="small">${Object.entries(resumen).map(([k, n]) => n + ' ' + V.textoEstado(k).toLowerCase()).join(' · ')}. Corrige o excluye las filas con error. Los duplicados se excluyen o se marcan como actualización (CU-03 FA-1).</p>
        ${V.tabla([{ h: 'Fila' }, { h: 'Nombre' }, { h: 'NIF' }, { h: 'Correo' }, { h: 'Estado' }, { h: '' }], imp.filas.map((f) => `<tr><td>${f.numeroFila}</td><td>${V.esc(f.datos.nombreComercial)}</td><td>${V.esc(f.datos.identificadorFiscal)}</td><td>${V.esc(f.datos.correoContacto)}</td>
          <td>${V.insignia(f.marcadaComoActualizacion ? 'EN_CURSO' : f.estado).replace(/>[^<]+</, f.marcadaComoActualizacion ? '>Actualizará<' : '$&')}${f.motivoError ? '<div class="small">' + V.esc(f.motivoError) + '</div>' : ''}</td>
          <td class="r nowrap">${f.estado === 'ERROR' ? '<button class="btn sm" data-act="corregir" data-n="' + f.numeroFila + '">Corregir</button> ' : ''}${f.estado === 'DUPLICADO' && !f.marcadaComoActualizacion ? '<button class="btn sm" data-act="actualizar" data-n="' + f.numeroFila + '">Actualizar existente</button> ' : ''}${f.estado !== 'EXCLUIDA' ? '<button class="btn sm" data-act="excluir" data-n="' + f.numeroFila + '">Excluir</button>' : ''}</td></tr>`))}
        <div class="btnbar end"><button class="btn" data-act="cancelar">Cancelar importación</button><button class="btn p" data-act="confirmar">Confirmar importación</button></div></section>`;
    },
    acts: {
      archivo(el) {
        const f = el.files[0]; if (!f) return;
        const lector = new FileReader();
        lector.onload = () => { const r = V.ejecutar(() => V.F.clientes.previsualizarImportacion(f.name, String(lector.result))); if (r.ok) { V.ui.importacion = r.valor.id; V.refrescar(); } };
        lector.readAsText(f, 'utf-8');
      },
      ejemplo() {
        const csv = 'nombreComercial;razonSocial;identificadorFiscal;domicilioFiscal;pais;moneda;nombreContacto;correoContacto\nNordeste Eólica;Nordeste Eólica S.L.;B10000001;C/ Real 3, Lugo;España;EUR;Marta Varela;facturas@nordeste.es\nPirineo Hidro;Pirineo Hidro S.A.;A10000002;Av. Pirineos 8, Huesca;España;EUR;Jon Ferrer;admin@pirineohidro.es\nSin Correo S.L.;Sin Correo S.L.;B10000003;C/ Mayor 2, Teruel;España;EUR;Pepa Gil;pepa(arroba)sincorreo\nAlfa Renovables;Alfa Renovables S.L.;B12345678;C/ Mayor 1, 50001 Zaragoza;España;EUR;Luis Mora;pagos@alfa-renovables.es';
        const r = V.ejecutar(() => V.F.clientes.previsualizarImportacion('clientes_ejemplo.csv', csv));
        if (r.ok) { V.ui.importacion = r.valor.id; V.refrescar(); }
      },
      corregir(el) {
        const imp = V.F.clientes.obtenerImportacion(V.ui.importacion);
        const f = imp.filas.find((x) => x.numeroFila === Number(el.dataset.n));
        V.dialogo({ titulo: 'Corregir fila ' + f.numeroFila, cuerpo: Object.keys(f.datos).map((k) => V.campo({ label: k, name: k, value: f.datos[k] })).join(''),
          pie: '<button class="btn" data-act="close">Cancelar</button><button class="btn p" data-act="ok">Validar de nuevo</button>',
          acts: { ok(b) { const m = b.closest('.modal'); if (V.ejecutar(() => V.F.clientes.corregirFila(imp.id, f.numeroFila, V.datos(m)), m).ok) { V.cerrarDialogo(); V.refrescar(); } } } });
      },
      excluir(el) { V.ejecutar(() => V.F.clientes.excluirFila(V.ui.importacion, Number(el.dataset.n))); V.refrescar(); },
      actualizar(el) { V.ejecutar(() => V.F.clientes.marcarFilaComoActualizacion(V.ui.importacion, Number(el.dataset.n))); V.refrescar(); },
      cancelar() { V.ejecutar(() => V.F.clientes.cancelarImportacion(V.ui.importacion)); V.ui.importacion = null; V.refrescar(); V.aviso('Importación cancelada. No se ha guardado nada.'); },
      confirmar() { const r = V.ejecutar(() => V.F.clientes.confirmarImportacion(V.ui.importacion)); if (r.ok) V.refrescar(); },
      otra() { V.ui.importacion = null; V.refrescar(); },
    },
  };

  /* ============================================================ UI-08 */
  const idSuscripcion = (d) => { const q = new URLSearchParams(location.hash.split('?')[1] || ''); return q.get('s') || (d.suscripciones[0] && d.suscripciones[0].suscripcion.id); };
  V.vistas.bajaPausa = {
    menu: 'clients',
    render(p) {
      const d = V.F.clientes.obtenerFicha(p.id);
      const sid = idSuscripcion(d);
      const x = d.suscripciones.find((s) => s.suscripcion.id === sid);
      const hoy = V.F.sesion.fechaTrabajo();
      const cab = V.cabecera('Baja o pausa de suscripción', '', '<a href="#/clientes">Clientes</a> / ' + V.enlaceCliente(d.cliente) + ' / Baja o pausa');
      if (!x) return cab + V.alerta('w', 'El cliente no tiene suscripciones.');
      const s = x.suscripcion;
      const modo = V.ui.modoBaja || 'pausa';
      const pendientes = d.facturas.filter((f) => f.factura.estaPendienteDeCobro()).length;
      return cab + `<div class="grid2"><section class="card"><h2>${V.esc(s.plan)} · ${V.din(s.precioVigente, true)}/mes</h2><p>${V.insignia(s.estado)} ${V.esc(x.resumen)}</p>
        ${V.pestanas([['pausa', 'Pausar'], ['baja', 'Dar de baja']].concat(s.fechaInicioPausa || (s.fechaBaja && s.fechaBaja > hoy) ? [['reactivar', 'Reactivar']] : []), modo)}
        ${modo === 'pausa' ? `<form data-submit="pausar" novalidate>${V.campo({ label: 'Motivo', name: 'motivo', type: 'textarea', req: true })}<div class="row">${V.campo({ label: 'Desde', name: 'desde', type: 'date', value: hoy, req: true })}${V.campo({ label: 'Reactivación prevista', name: 'reactivacion', type: 'date', hint: 'Opcional' })}</div>
            <p class="small">Mientras dure la pausa no se generan mensualidades (CU-11 FA-1).</p><div class="btnbar end"><button class="btn p">Programar pausa</button></div></form>`
          : modo === 'baja' ? `<form data-submit="baja" novalidate>${V.campo({ label: 'Motivo', name: 'motivo', type: 'textarea', req: true })}${V.campo({ label: 'Fecha de baja', name: 'fecha', type: 'date', value: hoy, req: true })}
            ${pendientes ? V.alerta('w', 'El cliente tiene ' + pendientes + ' facturas pendientes: el recobro sigue activo tras la baja (BR-14).') : ''}<div class="btnbar end"><button class="btn dp">Dar de baja</button></div></form>`
          : '<p>La suscripción vuelve a facturarse desde el próximo periodo.</p><div class="btnbar end"><button class="btn p" data-act="reactivar">Reactivar ahora</button></div>'}
        </section><section class="card"><h2>Historial del cliente</h2><ol class="timeline">${d.cliente.lineaTemporal.slice(0, 8).map((e) => '<li><time>' + V.dmy(e.fecha) + '</time> ' + V.esc(e.texto) + '</li>').join('')}</ol></section></div>`;
    },
    acts: {
      tab(el) { V.ui.modoBaja = el.dataset.k; V.refrescar(); },
      pausar(form) { V.limpiarErrores(form); const d = V.datos(form); if (!d.motivo.trim()) return V.errorCampo(form.motivo, 'Indica el motivo.'); const sid = idSuscripcion(V.F.clientes.obtenerFicha(V.actual.params.id)); if (V.ejecutar(() => V.F.clientes.pausarSuscripcion(sid, d.motivo, d.desde, d.reactivacion), form).ok) { V.ir('#/clientes/' + V.actual.params.id); V.aviso('Pausa programada.'); } },
      baja(form) {
        V.limpiarErrores(form); const d = V.datos(form); if (!d.motivo.trim()) return V.errorCampo(form.motivo, 'Indica el motivo.');
        const sid = idSuscripcion(V.F.clientes.obtenerFicha(V.actual.params.id));
        V.confirmar({ titulo: 'Confirmar baja', texto: 'La suscripción deja de facturarse desde el ' + V.dmy(d.fecha) + '.', ok: 'Dar de baja', peligro: true, alAceptar: () => { const r = V.ejecutar(() => V.F.clientes.darDeBajaSuscripcion(sid, d.fecha, d.motivo), form); if (r.ok) { V.ir('#/clientes/' + V.actual.params.id); V.aviso('Baja registrada.'); } } });
      },
      reactivar() { const sid = idSuscripcion(V.F.clientes.obtenerFicha(V.actual.params.id)); if (V.ejecutar(() => V.F.clientes.reactivarSuscripcion(sid)).ok) { V.ui.modoBaja = 'pausa'; V.ir('#/clientes/' + V.actual.params.id); V.aviso('Suscripción reactivada.'); } },
    },
  };

  /* ============================================================ UI-09 */
  V.vistas.descuento = {
    menu: 'clients',
    render(p) {
      const d = V.F.clientes.obtenerFicha(p.id);
      const sid = idSuscripcion(d);
      const x = d.suscripciones.find((s) => s.suscripcion.id === sid);
      const cab = V.cabecera('Solicitar descuento', '', '<a href="#/clientes">Clientes</a> / ' + V.enlaceCliente(d.cliente) + ' / Descuento');
      if (!x) return cab + V.alerta('w', 'El cliente no tiene suscripciones.');
      const hoy = V.F.sesion.fechaTrabajo();
      return cab + `<div class="grid2"><form class="card" data-submit="enviar" novalidate><h2>${V.esc(x.suscripcion.plan)} · ${V.din(x.suscripcion.precioVigente, true)}/mes</h2>
        <div class="row">${V.campo({ label: 'Tipo', name: 'tipo', type: 'select', options: [['PORCENTAJE', 'Porcentaje'], ['IMPORTE', 'Importe fijo (EUR)']], on: 'previa' })}${V.campo({ label: 'Valor', name: 'valor', req: true, on: 'previa', attrs: ' inputmode="decimal"' })}</div>
        <div class="row">${V.campo({ label: 'Vigente desde', name: 'fechaVigencia', type: 'date', value: hoy, req: true })}${V.campo({ label: 'Hasta', name: 'fechaFin', type: 'date', hint: 'Opcional' })}</div>
        ${V.campo({ label: 'Motivo', name: 'motivo', type: 'textarea', req: true })}
        <div class="btnbar end"><a class="btn" href="#/clientes/${p.id}">Cancelar</a><button class="btn p">Enviar a aprobación</button></div></form>
        <section class="card"><h2>Efecto en la mensualidad</h2><div id="efecto" aria-live="polite"><p class="small">Escribe el valor para ver el resultado.</p></div>
        <h2>Solicitudes anteriores</h2>${V.tabla([{ h: 'Descuento' }, { h: 'Estado' }], d.descuentos.map((s) => '<tr><td>' + V.esc(s.descripcion()) + '<div class="small">' + V.esc(s.motivo) + '</div></td><td>' + V.insignia(s.estado) + '</td></tr>'), 'Sin solicitudes.')}</section></div>`;
    },
    acts: {
      previa(el) {
        const form = el.closest('form'); const d = V.datos(form);
        const sid = idSuscripcion(V.F.clientes.obtenerFicha(V.actual.params.id));
        const r = V.ejecutar(() => V.F.clientes.previsualizarDescuento(sid, d.tipo, d.valor));
        const box = document.getElementById('efecto');
        if (!r.ok) return;
        const k = r.valor;
        box.innerHTML = k.error ? '<p class="small">' + V.esc(k.error) + '</p>'
          : `<dl class="dl"><dt>Mensualidad</dt><dd>${V.din(k.mensualidad, true)}</dd><dt>Descuento</dt><dd>−${V.din(k.descuento, true)}</dd><dt>Resultado</dt><dd><b>${V.din(k.resultado, true)}</b></dd></dl>` +
            (k.superaUmbral ? V.alerta('w', 'Supera el umbral del ' + k.umbral + ' %: lo decide el Superadministrador (CU-09).') : '<p class="small">Lo decide un Administrador distinto de quien lo solicita (BR-12).</p>');
      },
      enviar(form) {
        V.limpiarErrores(form);
        const sid = idSuscripcion(V.F.clientes.obtenerFicha(V.actual.params.id));
        const r = V.ejecutar(() => V.F.clientes.solicitarDescuento(V.actual.params.id, { ...V.datos(form), idSuscripcion: sid }), form);
        if (!r.ok) return;
        V.ir('#/clientes/' + V.actual.params.id);
        V.aviso(r.valor.superaUmbral ? 'Solicitud enviada al Superadministrador (supera el ' + r.valor.umbral + ' %).' : 'Solicitud enviada a aprobación.');
      },
    },
  };

  V.ruta('#/clientes', 'clientes', 'UI-04');
  V.ruta('#/clientes/nuevo', 'formCliente', 'UI-06');
  V.ruta('#/clientes/importar', 'importar', 'UI-07');
  V.ruta('#/clientes/:id/editar', 'formCliente', 'UI-06');
  V.ruta('#/clientes/:id/baja-pausa', 'bajaPausa', 'UI-08');
  V.ruta('#/clientes/:id/descuento', 'descuento', 'UI-09');
  V.ruta('#/clientes/:id', 'ficha', 'UI-05');
})();
