/*
 * UI-10 Aprobaciones · UI-20 Dashboard · UI-21 Objetivos y centros de coste · UI-22 Alertas · UI-23 Plantillas
 * UI-24 Usuarios y asignación · UI-25 Acción masiva · UI-26 Monitorización · UI-27 Auditoría · UI-28 Configuración
 */
(function () {
  'use strict';
  const V = window.V;
  const NOMBRE_TIPO = { factura: 'Factura retenida', descuento: 'Descuento', excepcion: 'Excepción comercial', tarifa: 'Revisión de tarifa', operacion: 'Operación excepcional', accion: 'Acción masiva' };
  const NOMBRE_DECISION = { aprobar: 'Aprobar', condicionar: 'Aprobar con condición', rechazar: 'Rechazar', informacion: 'Pedir información', escalar: 'Escalar al Superadministrador' };

  /* ============================================================ UI-10 */
  V.vistas.aprobaciones = {
    render() {
      const l = V.F.administracion.bandejaAprobaciones();
      const decidibles = l.filter((a) => a.puedeDecidir);
      return V.cabecera('Bandeja de aprobaciones', '', '', decidibles.length + ' solicitudes que puedes decidir. Nadie decide sus propias solicitudes (BR-12).') +
        '<div class="card list">' + (l.length ? l.map((a) => `<div class="li appr ${a.puedeDecidir ? '' : 'muted'}"><div class="li-b">
          <span class="badge i tipo">${NOMBRE_TIPO[a.tipo]}</span><span><a href="${a.ruta}"><b>${V.esc(a.titulo)}</b></a>${a.cliente && a.cliente !== '—' ? ' · ' + V.esc(a.cliente) : ''}</span>
          <small>${V.esc(a.detalle)}</small><small>Solicitado por ${V.esc(a.solicitante)} · ${V.dmyHm(a.fecha)} · ${V.insignia(a.estado)}</small>
          ${a.motivoNoPuede ? '<small class="warn">' + V.esc(a.motivoNoPuede) + '</small>' : ''}</div>
          <div class="btnbar">${a.puedeDecidir ? a.acciones.map((d) => `<button class="btn sm ${d === 'aprobar' ? 'p' : d === 'rechazar' ? 'd' : ''}" data-act="decidir" data-tipo="${a.tipo}" data-id="${a.id}" data-d="${d}">${NOMBRE_DECISION[d]}</button>`).join('') : ''}</div></div>`).join('') : '<div class="tempty">No hay solicitudes pendientes.</div>') + '</div>';
    },
    acts: {
      decidir(el) {
        const { tipo, id, d } = el.dataset;
        const necesitaTexto = ['rechazar', 'informacion', 'condicionar'].includes(d);
        const hacer = (texto) => { const r = V.ejecutar(() => V.F.administracion.decidir(tipo, id, d, texto)); if (!r.ok) return false; const v = r.valor; if (v && v.correcto === false) { V.aviso(v.causa, 'err'); } else V.aviso((v && v.causa) || NOMBRE_DECISION[d] + ': hecho.'); V.refrescar(); return true; };
        V.confirmar({ titulo: NOMBRE_DECISION[d], texto: '¿Confirmas la decisión? Queda registrada en la auditoría.', motivo: necesitaTexto ? (d === 'condicionar' ? 'Condición' : 'Motivo') : null, ok: NOMBRE_DECISION[d], peligro: d === 'rechazar', alAceptar: (texto) => hacer(texto) });
      },
    },
  };

  /* ============================================================ UI-20 */
  V.vistas.dashboard = {
    render() {
      const f = V.ui.filtroDash || {};
      const d = V.F.administracion.dashboard(f);
      const abierto = V.ui.cifraDash;
      const cifra = (k, label, cls) => V.kpi(label, V.din(d.cifras[k].valor, true), d.cifras[k].n + ' facturas · ver detalle', cls, { act: 'detalle', k, abierto: abierto === k });
      const det = abierto ? V.F.administracion.detalleCifra(abierto, f) : null;
      return V.cabecera('Dashboard financiero', '', '', 'Cifras en ' + d.moneda + ' calculadas con importes exactos (Dinero). Cada cifra muestra su detalle (UR-04).') +
        `<form class="card filters row wrap" data-submit="nada">${V.campo({ label: 'Periodo', name: 'periodo', type: 'month', value: d.periodo, on: 'filtrar' })}${V.campo({ label: 'Cliente', name: 'idCliente', type: 'select', value: f.idCliente || '', options: [['', 'Todos']].concat(d.clientes.map((c) => [c.id, c.nombre])), on: 'filtrar' })}</form>
        <div class="kpis">${cifra('facturado', 'Facturado en ' + V.esc(d.nombrePeriodo))}${cifra('cobrado', 'Cobrado en el periodo')}${cifra('pendiente', 'Pendiente de cobro')}${cifra('vencido', 'Vencido', 'bad')}</div>
        ${det ? '<section class="card"><h2>Detalle: ' + abierto + '</h2>' + V.tabla([{ h: 'Factura' }, { h: 'Cliente' }, { h: 'Estado' }, { h: 'Importe', r: 1 }], det.map((x) => `<tr><td>${V.enlaceFactura(x.factura)}</td><td>${V.esc(x.cliente)}</td><td>${V.insignia(x.estado)}</td><td class="r nowrap">${V.din(x.importe)}</td></tr>`), 'Sin facturas.') + '</section>' : ''}
        <div class="grid2"><section class="card"><h2>Objetivo de ${V.esc(d.nombrePeriodo)}</h2>${d.objetivo ? `<p class="big">${d.objetivo.cumplimiento} %</p><div class="bar"><span style="width:${Math.min(100, d.objetivo.cumplimiento)}%"></span></div><p class="small">${V.din(d.cifras.facturado.valor, true)} de ${V.din(d.objetivo.valor, true)}</p>` : '<p class="small">Sin objetivo. <a href="#/objetivos">Definirlo</a></p>'}</section>
          <section class="card"><h2>Antigüedad de la deuda vencida</h2>${d.antiguedad.map((t) => `<div class="hbar"><span class="lbl">${t.nombre}</span><span class="track"><span style="width:${t.proporcion}%"></span></span><span class="r nowrap">${V.din(t.valor)} (${t.n})</span></div>`).join('')}</section>
          <section class="card"><h2>Facturado por centro de coste</h2>${V.tabla([{ h: 'Centro' }, { h: 'Facturado', r: 1 }], d.porCentro.map((c) => `<tr><td>${V.esc(c.nombre)}</td><td class="r">${V.din(c.facturado, true)}</td></tr>`))}</section></div>`;
    },
    acts: {
      nada() {},
      filtrar(el) { V.ui.filtroDash = V.datos(el.closest('form')); V.refrescar(); },
      detalle(el) { V.ui.cifraDash = V.ui.cifraDash === el.dataset.k ? null : el.dataset.k; V.refrescar(); },
    },
  };

  /* ============================================================ UI-21 */
  V.vistas.objetivos = {
    render() {
      const d = V.F.administracion.objetivosYCentros();
      return V.cabecera('Objetivos y centros de coste') + `<div class="grid2">
        <section class="card"><h2>Objetivos de facturación</h2>
          <form class="row" data-submit="objetivo" novalidate>${V.campo({ label: 'Periodo', name: 'periodo', type: 'month', req: true })}${V.campo({ label: 'Objetivo (EUR)', name: 'valor', req: true, attrs: ' inputmode="decimal"' })}<button class="btn p" style="margin-top:24px">Guardar</button></form>
          ${V.tabla([{ h: 'Periodo' }, { h: 'Objetivo', r: 1 }], d.objetivos.map((o) => `<tr><td>${V.mes(o.periodo)}</td><td class="r">${V.din(o.valor, true)}</td></tr>`))}
          <h3>Historial de cambios (FR-41)</h3>${V.tabla([{ h: 'Fecha' }, { h: 'Usuario' }, { h: 'Cambio' }], d.historial.map(({ evento: e, autor }) => `<tr><td>${V.dmyHm(e.fechaHora)}</td><td>${V.esc(autor)}</td><td>${V.esc(e.accion)}: ${e.valoresAnteriores ? V.esc(e.valoresAnteriores.valor) + ' → ' : ''}${V.esc(e.valoresNuevos.valor)}</td></tr>`), 'Sin cambios registrados.')}</section>
        <section class="card"><h2>Centros de coste</h2>
          <form class="row" data-submit="centro" novalidate>${V.campo({ label: 'Nombre', name: 'nombre', req: true, cls: 'grow' })}${V.campo({ label: 'Tipo', name: 'tipo', type: 'select', options: [['ZONA', 'Zona'], ['PROYECTO', 'Proyecto']] })}<button class="btn p" style="margin-top:24px">Crear</button></form>
          ${V.tabla([{ h: 'Centro' }, { h: 'Tipo' }, { h: 'Clientes' }, { h: 'Estado' }, { h: '' }], d.centros.map(({ centro: c, clientes }) => `<tr><td>${V.esc(c.nombre)}</td><td>${V.texto(c.tipo)}</td><td>${clientes}</td><td>${V.insignia(c.activo ? 'ACTIVO' : 'INACTIVA')}</td><td class="r nowrap"><button class="btn sm" data-act="renombrar" data-id="${c.id}" data-n="${V.esc(c.nombre)}">Renombrar</button> <button class="btn sm" data-act="alternar" data-id="${c.id}">${c.activo ? 'Desactivar' : 'Activar'}</button></td></tr>`))}</section></div>`;
    },
    acts: {
      objetivo(form) { V.limpiarErrores(form); const d = V.datos(form); if (V.ejecutar(() => V.F.administracion.guardarObjetivo(d.periodo, d.valor), form).ok) { V.refrescar(); V.aviso('Objetivo guardado.'); } },
      centro(form) { V.limpiarErrores(form); const d = V.datos(form); if (V.ejecutar(() => V.F.administracion.crearCentroCoste(d.nombre, d.tipo), form).ok) { V.refrescar(); V.aviso('Centro creado.'); } },
      renombrar(el) { V.dialogo({ titulo: 'Renombrar centro', cuerpo: V.campo({ label: 'Nombre', name: 'nombre', value: el.dataset.n }), pie: '<button class="btn" data-act="close">Cancelar</button><button class="btn p" data-act="ok">Guardar</button>', acts: { ok(b) { const m = b.closest('.modal'); if (V.ejecutar(() => V.F.administracion.renombrarCentroCoste(el.dataset.id, m.querySelector('[name=nombre]').value), m).ok) { V.cerrarDialogo(); V.refrescar(); } } } }); },
      alternar(el) { V.ejecutar(() => V.F.administracion.alternarCentroCoste(el.dataset.id)); V.refrescar(); },
    },
  };

  /* ============================================================ UI-22 */
  V.vistas.alertas = {
    render() {
      const l = V.F.administracion.reglasAlerta();
      return V.cabecera('Configuración de alertas', '<button class="btn" data-act="evaluar">Evaluar ahora</button>', '', 'Cada caso se avisa una vez al responsable del cliente (CU-23, CU-24).') +
        `<form class="card row wrap" data-submit="crear" novalidate>${V.campo({ label: 'Tipo', name: 'tipo', type: 'select', options: [['DIAS_VENCIDA', 'Factura vencida más de N días'], ['IMPORTE_PENDIENTE', 'Cliente con más de X EUR pendientes']] })}${V.campo({ label: 'Umbral', name: 'umbral', req: true })}<button class="btn p" style="margin-top:24px">Añadir regla</button></form>
        <div class="card">${V.tabla([{ h: 'Regla' }, { h: 'Casos hoy' }, { h: 'Activa' }, { h: '' }], l.map(({ regla: r, casos }) => `<tr><td>${V.esc(r.descripcion())}</td><td>${casos}</td><td><input type="checkbox" role="switch" class="sw" data-change="activar" data-id="${r.id}" ${r.activa ? 'checked' : ''} aria-label="Activa"></td><td class="r nowrap"><button class="btn sm" data-act="editar" data-id="${r.id}" data-t="${r.tipo}" data-u="${V.esc(r.umbral)}">Cambiar umbral</button> <button class="btn sm d" data-act="eliminar" data-id="${r.id}">Eliminar</button></td></tr>`), 'Sin reglas.')}</div>`;
    },
    acts: {
      crear(form) { V.limpiarErrores(form); if (V.ejecutar(() => V.F.administracion.guardarReglaAlerta(V.datos(form)), form).ok) { V.refrescar(); V.aviso('Regla creada.'); } },
      activar(el) { const r = V.F.administracion.reglasAlerta().find((x) => x.regla.id === el.dataset.id).regla; V.ejecutar(() => V.F.administracion.guardarReglaAlerta({ id: r.id, tipo: r.tipo, umbral: r.umbral, activa: el.checked })); V.refrescar(); },
      editar(el) { V.dialogo({ titulo: 'Cambiar umbral', cuerpo: V.campo({ label: 'Umbral', name: 'umbral', value: el.dataset.u }), pie: '<button class="btn" data-act="close">Cancelar</button><button class="btn p" data-act="ok">Guardar</button>', acts: { ok(b) { const m = b.closest('.modal'); if (V.ejecutar(() => V.F.administracion.guardarReglaAlerta({ id: el.dataset.id, tipo: el.dataset.t, umbral: m.querySelector('[name=umbral]').value }), m).ok) { V.cerrarDialogo(); V.refrescar(); } } } }); },
      eliminar(el) { V.confirmar({ titulo: 'Eliminar regla', texto: 'La regla deja de evaluarse.', ok: 'Eliminar', peligro: true, alAceptar: () => { V.F.administracion.eliminarReglaAlerta(el.dataset.id); V.refrescar(); } }); },
      evaluar() { const r = V.ejecutar(() => V.F.administracion.evaluarAlertas()); if (r.ok) { V.refrescar(); V.aviso(r.valor + ' avisos nuevos.'); } },
    },
  };

  /* ============================================================ UI-23 */
  V.vistas.plantillas = {
    render() {
      const l = V.F.administracion.plantillas();
      const id = V.ui.plantilla || (l[0] && l[0].id);
      const p = l.find((x) => x.id === id) || l[0];
      const versiones = p ? V.F.administracion.versionesPlantilla(p.id) : [];
      return V.cabecera('Plantillas de comunicación', '', '', 'Cada cambio crea una versión nueva; las comunicaciones enviadas guardan la versión que usaron (BR-11).') + `<div class="split">
        <section class="card">${V.tabla([{ h: 'Plantilla' }, { h: 'Idioma' }, { h: 'Versión' }], l.map((x) => `<tr class="${x.id === p.id ? 'sel' : ''}"><td><a href="#/plantillas" data-act="elegir" data-id="${x.id}">${V.texto(x.tipo)}</a></td><td>${x.idioma}</td><td>v${x.version}</td></tr>`))}</section>
        ${p ? `<form class="card" data-submit="guardar" novalidate><h2>${V.texto(p.tipo)} · ${p.idioma} · v${p.version}</h2>
          ${V.campo({ label: 'Asunto', name: 'asunto', value: p.asunto, req: true, on: 'previa' })}${V.campo({ label: 'Contenido', name: 'contenido', type: 'textarea', rows: 8, value: p.contenido, req: true, on: 'previa' })}
          <p class="small">Variables: {empresa} {contacto} {numero} {importe} {vencimiento} {responsable} {emisor}</p>
          <div id="previa" class="card inset" aria-live="polite"></div>
          <div class="btnbar end"><button class="btn p">Guardar como v${p.version + 1}</button></div>
          <h3>Versiones</h3>${V.tabla([{ h: 'Versión' }, { h: 'Fecha' }, { h: 'Autor' }, { h: 'Estado' }], versiones.map(({ plantilla: x, autor }) => `<tr><td>v${x.version}</td><td>${V.dmyHm(x.fecha)}</td><td>${V.esc(autor)}</td><td>${V.insignia(x.activa ? 'ACTIVA' : 'INACTIVA')}</td></tr>`))}</form>` : ''}</div>`;
    },
    mount(raiz) { const i = raiz.querySelector('[name=asunto]'); if (i) V.vistas.plantillas.acts.previa(i); },
    acts: {
      elegir(el) { V.ui.plantilla = el.dataset.id; V.refrescar(); },
      previa(el) {
        const form = el.closest('form');
        const r = V.ejecutar(() => V.F.administracion.previsualizarPlantilla(form.asunto.value, form.contenido.value));
        if (!r.ok) return;
        const v = r.valor;
        form.querySelector('#previa').innerHTML = '<p><b>' + V.esc(v.asunto) + '</b></p><p class="pre">' + V.esc(v.contenido) + '</p>' + (v.desconocidas.length ? V.alerta('e', 'Variables no válidas: {' + v.desconocidas.map(V.esc).join('}, {') + '}') : '');
      },
      guardar(form) { V.limpiarErrores(form); const id = V.ui.plantilla || V.F.administracion.plantillas()[0].id; const r = V.ejecutar(() => V.F.administracion.guardarPlantilla(id, form.asunto.value, form.contenido.value), form); if (r.ok) { V.ui.plantilla = r.valor.id; V.refrescar(); V.aviso('Versión ' + r.valor.version + ' guardada.'); } },
    },
  };

  /* ============================================================ UI-24 */
  const ROLES = ['Usuario operativo', 'Administrador', 'Superadministrador'];
  V.vistas.usuarios = {
    render() {
      const l = V.F.administracion.usuarios();
      const sel = V.ui.usuarioSel;
      const clientes = sel ? V.F.clientes.buscarClientes({ idResponsable: sel }) : [];
      return V.cabecera('Usuarios y asignación de clientes', '<button class="btn p" data-act="invitar">Invitar usuario</button>') +
        `<div class="card">${V.tabla([{ h: 'Usuario' }, { h: 'Perfil' }, { h: 'Clientes' }, { h: 'Doble factor' }, { h: 'Estado' }, { h: '' }], l.map(({ usuario: u, clientes: n, token }) => `<tr class="${sel === u.id ? 'sel' : ''}">
          <td><b>${V.esc(u.nombre)}</b><div class="small">${V.esc(u.correoCorporativo)}</div></td>
          <td>${V.campo({ label: '<span class="sr">Perfil</span>', name: 'rol-' + u.id, type: 'select', value: u.rol, options: ROLES, on: 'rol' }).replace('data-change="rol"', 'data-change="rol" data-id="' + u.id + '"')}</td>
          <td><a href="#/usuarios" data-act="ver" data-id="${u.id}">${n}</a></td><td>${u.dobleFactorActivo ? 'Sí' : 'No'}</td>
          <td>${V.insignia(u.estado)}${token ? '<div class="small"><a href="#/activar/' + token + '">Enlace de activación</a></div>' : ''}</td>
          <td class="r">${u.estado === 'DESACTIVADO' ? '<button class="btn sm" data-act="reactivar" data-id="' + u.id + '">Reactivar</button>' : '<button class="btn sm d" data-act="desactivar" data-id="' + u.id + '">Desactivar</button>'}</td></tr>`))}</div>
        ${sel ? `<section class="card"><h2>Clientes asignados a ${V.esc(l.find((x) => x.usuario.id === sel).usuario.nombre)}</h2>
          ${V.tabla([{ h: 'Cliente' }, { h: 'Estado' }], clientes.map(({ cliente: c }) => `<tr><td>${V.enlaceCliente(c)}</td><td>${V.insignia(c.estado)}</td></tr>`), 'Sin clientes asignados.')}
          <p class="small">Para reasignar sus clientes, usa la <a href="#/accion-masiva" data-act="reasignar" data-id="${sel}">acción masiva de reasignación</a> (CU-32).</p></section>` : ''}`;
    },
    acts: {
      ver(el) { V.ui.usuarioSel = el.dataset.id; V.refrescar(); },
      reasignar(el) { V.ui.accionMasiva = { tipo: 'REASIGNAR_CLIENTES', ids: V.F.clientes.buscarClientes({ idResponsable: el.dataset.id }).map((x) => x.cliente.id) }; V.ir('#/accion-masiva'); },
      rol(el) { const r = V.ejecutar(() => V.F.administracion.cambiarRol(el.dataset.id, el.value)); V.refrescar(); if (r.ok) V.aviso('Perfil cambiado a ' + el.value + '.'); },
      desactivar(el) { V.confirmar({ titulo: 'Desactivar usuario', texto: 'No podrá iniciar sesión; su rastro en la auditoría se conserva (FR-07).', ok: 'Desactivar', peligro: true, alAceptar: () => { if (V.ejecutar(() => V.F.administracion.desactivarUsuario(el.dataset.id)).ok) V.refrescar(); } }); },
      reactivar(el) { if (V.ejecutar(() => V.F.administracion.reactivarUsuario(el.dataset.id)).ok) V.refrescar(); },
      invitar() {
        V.dialogo({ titulo: 'Invitar usuario', cuerpo: V.campo({ label: 'Nombre', name: 'nombre', req: true }) + V.campo({ label: 'Correo corporativo', name: 'correo', type: 'email', req: true, ph: 'nombre@turbineh.com' }) + V.campo({ label: 'Perfil', name: 'rol', type: 'select', options: ROLES }),
          pie: '<button class="btn" data-act="close">Cancelar</button><button class="btn p" data-act="ok">Enviar invitación</button>',
          acts: { ok(b) { const m = b.closest('.modal'); const d = V.datos(m); const r = V.ejecutar(() => V.F.administracion.invitarUsuario(d.nombre, d.correo, d.rol), m); if (r.ok) { V.cerrarDialogo(); V.refrescar(); V.aviso('Invitación enviada (simulada). Enlace: ' + r.valor.enlace); } } } });
      },
    },
  };

  /* ============================================================ UI-25 */
  V.vistas.accionMasiva = {
    render() {
      const st = (V.ui.accionMasiva = V.ui.accionMasiva || { tipo: 'ETIQUETAR_CLIENTES', ids: [] });
      const cs = V.F.clientes.buscarClientes({});
      const resp = V.F.clientes.opcionesFiltro().responsables;
      const prev = st.ids.length && st.parametro ? V.ejecutar(() => V.F.administracion.prepararAccionMasiva(st.tipo, st.ids, st.parametro)) : null;
      const hist = V.F.administracion.historialAcciones();
      return V.cabecera('Acción masiva', '', '', 'Se ejecuta como un comando (PD-07): todo o nada, queda registrada y se puede deshacer.') +
        `<div class="split"><section class="card"><h2>1. Selecciona clientes <span class="tcount">${st.ids.length}</span></h2>
          <div class="toolbar"><button class="btn sm l" data-act="todos">Seleccionar todos</button><button class="btn sm l" data-act="ninguno">Ninguno</button></div>
          ${V.tabla([{ h: '' }, { h: 'Cliente' }, { h: 'Responsable' }, { h: 'Etiquetas' }], cs.map(({ cliente: c, responsable }) => `<tr><td><input type="checkbox" data-change="marcar" data-id="${c.id}" ${st.ids.includes(c.id) ? 'checked' : ''} aria-label="${V.esc(c.nombreComercial)}"></td><td>${V.esc(c.nombreComercial)}</td><td>${V.esc(responsable)}</td><td>${c.etiquetas.map(V.etiqueta).join(' ')}</td></tr>`))}</section>
        <section class="card"><h2>2. Acción</h2>
          ${V.campo({ label: 'Acción', name: 'tipo', type: 'select', value: st.tipo, options: [['ETIQUETAR_CLIENTES', 'Etiquetar clientes'], ['REASIGNAR_CLIENTES', 'Reasignar responsable']], on: 'tipo' })}
          ${st.tipo === 'REASIGNAR_CLIENTES' ? V.campo({ label: 'Nuevo responsable', name: 'parametro', type: 'select', value: st.parametro || '', options: [['', 'Elige…']].concat(resp.map((r) => [r.id, r.nombre])), on: 'parametro' }) : V.campo({ label: 'Etiqueta', name: 'parametro', value: st.parametro || '', on: 'parametro' })}
          <h2>3. Revisa y confirma</h2>
          ${prev && prev.ok ? `<p>${V.esc(prev.valor.descripcion)}</p><p><b>${prev.valor.alcance}</b> clientes afectados.${prev.valor.excluidos.length ? ' Excluidos: ' + prev.valor.excluidos.map((x) => V.esc(x.nombre) + ' (' + x.motivo + ')').join(', ') + '.' : ''}</p>
            ${prev.valor.altoImpacto ? V.alerta('w', 'Afecta a más de ' + prev.valor.umbralAltoImpacto + ' clientes: necesita la aprobación de otro Administrador antes de ejecutarse (CU-32 FA-2).') : ''}
            ${V.campo({ label: 'Escribe el número de clientes afectados para confirmar', name: 'confirmacion', attrs: ' inputmode="numeric"' })}
            <div class="btnbar end"><button class="btn p" data-act="ejecutar">${prev.valor.altoImpacto ? 'Enviar a aprobación' : 'Ejecutar'}</button></div>` : '<p class="small">Selecciona clientes e indica el valor para ver el alcance exacto (FR-31).</p>'}
        </section></div>
        <section class="card"><h2>Historial</h2>${V.tabla([{ h: 'Fecha' }, { h: 'Acción' }, { h: 'Solicitante' }, { h: 'Aprobador' }, { h: 'Estado' }, { h: '' }], hist.map(({ accion: a, solicitante, aprobador }) => `<tr><td>${V.dmyHm(a.fecha)}</td><td>${V.esc(a.descripcion())}${a.error ? '<div class="small">' + V.esc(a.error) + '</div>' : ''}</td><td>${V.esc(solicitante)}</td><td>${V.esc(aprobador)}</td><td>${V.insignia(a.estado)}</td><td class="r">${a.estado === 'EJECUTADA' ? '<button class="btn sm" data-act="deshacer" data-id="' + a.id + '">Deshacer</button>' : ''}</td></tr>`), 'Sin acciones.')}</section>`;
    },
    acts: {
      marcar(el) { const st = V.ui.accionMasiva; if (el.checked) st.ids.push(el.dataset.id); else st.ids = st.ids.filter((x) => x !== el.dataset.id); V.refrescar(); },
      todos() { V.ui.accionMasiva.ids = V.F.clientes.buscarClientes({}).map((x) => x.cliente.id); V.refrescar(); },
      ninguno() { V.ui.accionMasiva.ids = []; V.refrescar(); },
      tipo(el) { V.ui.accionMasiva.tipo = el.value; V.ui.accionMasiva.parametro = ''; V.refrescar(); },
      parametro(el) { V.ui.accionMasiva.parametro = el.value; clearTimeout(V._tf); V._tf = setTimeout(() => { V.refrescar(); const i = document.querySelector('[name=parametro]'); if (i && i.tagName === 'INPUT') { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, el.tagName === 'INPUT' ? 400 : 0); },
      ejecutar() {
        const st = V.ui.accionMasiva;
        const conf = document.querySelector('[name=confirmacion]');
        const r = V.ejecutar(() => V.F.administracion.ejecutarAccionMasiva(st.tipo, st.ids, st.parametro, conf.value), conf.closest('section'));
        if (!r.ok) return;
        V.ui.accionMasiva = { tipo: st.tipo, ids: [] };
        V.refrescar();
        V.aviso(r.valor.pendiente ? 'Acción enviada a aprobación.' : 'Acción ejecutada sobre ' + r.valor.accion.aplicados.length + ' clientes. Puedes deshacerla desde el historial.');
      },
      deshacer(el) { V.confirmar({ titulo: 'Deshacer acción masiva', texto: 'Se restauran los valores anteriores de todos los clientes afectados.', ok: 'Deshacer', alAceptar: () => { if (V.ejecutar(() => V.F.administracion.deshacerAccionMasiva(el.dataset.id)).ok) { V.refrescar(); V.aviso('Acción deshecha.'); } } }); },
    },
  };

  /* ============================================================ UI-26 */
  V.vistas.monitorizacion = {
    render() {
      const d = V.F.administracion.monitorizacion();
      const p = d.proveedores;
      const ok = (b) => V.insignia(b ? 'ACTIVO' : 'ERROR').replace(/>[^<]+</, b ? '>Disponible<' : '>Sin servicio<');
      return V.cabecera('Monitorización', '<button class="btn" data-act="copia">Copia de seguridad</button><button class="btn" data-act="cola">Reintentar cola</button>', '', 'Métricas agregadas del sistema; no identifican a los empleados (FR-38).') +
        `<div class="kpis">${V.kpi('Facturas emitidas este mes', d.metricas.facturasEmitidasMes)}${V.kpi('Comunicaciones enviadas', d.metricas.comunicacionesEnviadas)}${V.kpi('Rebotes', d.metricas.rebotes, '', d.metricas.rebotes ? 'bad' : '')}${V.kpi('Errores de integración', d.metricas.erroresIntegracion)}</div>
        <div class="grid2"><section class="card"><h2>Tareas programadas</h2>
          <p>Última generación mensual: ${d.ultimaGeneracion ? V.esc(d.ultimaGeneracion.periodo) + ' · ' + V.insignia(d.ultimaGeneracion.estado) + '<div class="small">' + V.esc(d.ultimaGeneracion.resumen) + '</div>' : '—'}</p>
          <p>Última copia de seguridad: ${d.ultimaCopia ? V.dmyHm(d.ultimaCopia.fin) : '—'}</p>
          <div class="row">${V.campo({ label: 'Generar mensualidades del periodo', name: 'periodo', type: 'month', value: d.periodoActual })}<button class="btn" style="margin-top:24px" data-act="generar">Generar</button></div>
          ${V.tabla([{ h: 'Inicio' }, { h: 'Tarea' }, { h: 'Estado' }], d.ejecuciones.map((e) => `<tr><td>${V.dmyHm(e.inicio)}</td><td>${V.texto(e.tipo)} ${e.periodo || ''}<div class="small">${V.esc(e.resumen)}</div></td><td>${V.insignia(e.estado)}</td></tr>`))}</section>
        <section class="card"><h2>Simulador de integraciones</h2><p class="small">Stripe, Revolut y el proveedor de correo se simulan. Los pagos llegan en el formato propio de cada API y los adaptan AdaptadorStripe y AdaptadorRevolut (PD-01); los avisos de correo los traduce CanalEmail (PD-02).</p>
          ${V.tabla([{ h: 'Proveedor' }, { h: 'Estado' }, { h: '' }], [['stripe', 'Stripe'], ['revolut', 'Revolut'], ['correo', 'Proveedor de correo']].map(([k, n]) => `<tr><td>${n}</td><td>${ok(p[k])}</td><td class="r"><button class="btn sm" data-act="proveedor" data-k="${k}" data-v="${p[k] ? '0' : '1'}">${p[k] ? 'Simular caída' : 'Restablecer'}</button></td></tr>`), '', 'keep')}
          <h3>Pago entrante</h3><form class="row wrap" data-submit="pago" novalidate>${V.campo({ label: 'Fuente', name: 'fuente', type: 'select', options: [['STRIPE', 'Stripe'], ['REVOLUT', 'Revolut']] })}${V.campo({ label: 'Importe', name: 'importe', req: true, attrs: ' inputmode="decimal"' })}${V.campo({ label: 'Referencia', name: 'referencia', ph: 'F2026-000123' })}${V.campo({ label: 'Concepto', name: 'concepto' })}<button class="btn" style="margin-top:24px">Enviar al proveedor</button></form>
          <p class="small">Después, en Cobros, «Consultar pagos» lo recoge.</p></section></div>
        <div class="grid2"><section class="card"><h2>Correos recientes</h2>${V.tabla([{ h: 'Factura' }, { h: 'Destinatario' }, { h: 'Estado' }, { h: 'Aviso del proveedor' }], d.recientes.map((c) => `<tr><td>${V.esc(c.numeroFactura || '')}<div class="small">${V.texto(c.tipo)}</div></td><td>${V.esc(c.correoDestinatario)}</td><td>${V.insignia(c.estado)}</td><td class="r nowrap">${c.estado === 'ENVIADA' ? '<button class="btn sm" data-act="avisoCorreo" data-id="' + c.id + '" data-e="delivered">Entregado</button> <button class="btn sm d" data-act="avisoCorreo" data-id="' + c.id + '" data-e="bounced">Rebote</button>' : ''}</td></tr>`), 'Sin correos.')}
          <p class="small">En cola: ${d.cola.length}</p></section>
        <section class="card"><h2>Errores de integración</h2>${V.tabla([{ h: 'Id' }, { h: 'Fecha' }, { h: 'Origen' }, { h: 'Descripción' }], d.errores.map((e) => `<tr><td class="nowrap">${V.esc(e.id)}</td><td>${V.dmyHm(e.fecha)}</td><td>${V.esc(e.origen)}</td><td>${V.esc(e.descripcion)}</td></tr>`), 'Sin errores.')}</section></div>`;
    },
    acts: {
      copia() { if (V.ejecutar(() => V.F.administracion.copiaDeSeguridad()).ok) { V.refrescar(); V.aviso('Copia de seguridad completada.'); } },
      cola() { const r = V.ejecutar(() => V.F.facturacion.reintentarCola()); if (r.ok) { V.refrescar(); V.aviso(r.valor.enviadas + ' de ' + r.valor.total + ' comunicaciones enviadas.'); } },
      generar(el) { const per = el.closest('.row').querySelector('[name=periodo]').value; const r = V.ejecutar(() => V.F.facturacion.generarRecurrentes(per)); if (r.ok) { V.refrescar(); V.aviso('Generación ' + per + ': ' + r.valor.resumen); } },
      proveedor(el) {
        const v = el.dataset.v === '1';
        const r = el.dataset.k === 'correo' ? V.ejecutar(() => V.F.administracion.alternarProveedorCorreo(v)) : V.ejecutar(() => V.F.cobros.alternarProveedorPagos(el.dataset.k.toUpperCase(), v));
        if (r.ok) V.refrescar();
      },
      pago(form) { V.limpiarErrores(form); const d = V.datos(form); if (V.ejecutar(() => V.F.cobros.simularPagoEntrante(d.fuente, d.importe, d.referencia, d.concepto), form).ok) { form.reset(); V.aviso('Pago registrado en ' + d.fuente + '. Recógelo con «Consultar pagos».'); } },
      avisoCorreo(el) { const r = V.resultado(() => V.F.administracion.simularAvisoCorreo(el.dataset.id, el.dataset.e), null, false); if (r) { V.refrescar(); V.aviso(el.dataset.e === 'bounced' ? 'Rebote recibido: el Observer ha avisado al responsable y abierto una incidencia (PD-06).' : 'Entrega confirmada.'); } },
    },
  };

  /* ============================================================ UI-27 */
  V.vistas.auditoria = {
    render() {
      const f = V.ui.filtroAudit || {};
      const l = V.F.administracion.auditoria(f);
      const usuarios = V.F.clientes.opcionesFiltro().responsables;
      const json = (o) => (o ? V.esc(Object.entries(o).map(([k, v]) => k + ': ' + (typeof v === 'object' ? JSON.stringify(v) : v)).join(' · ')) : '');
      return V.cabecera('Registro de auditoría', '<button class="btn" data-act="exportar">' + V.icono('download') + ' Exportar CSV</button>', '', 'Solo lectura. Quién hizo qué, cuándo, y los valores antes y después (CU-34).') +
        `<form class="card filters row wrap" data-submit="nada">${V.campo({ label: 'Buscar', name: 'texto', type: 'search', value: f.texto || '', on: 'filtrar', cls: 'grow' })}${V.campo({ label: 'Usuario', name: 'idAutor', type: 'select', value: f.idAutor || '', options: [['', 'Todos']].concat(usuarios.map((u) => [u.id, u.nombre])), on: 'filtrar' })}${V.campo({ label: 'Desde', name: 'desde', type: 'date', value: f.desde || '', on: 'filtrar' })}${V.campo({ label: 'Hasta', name: 'hasta', type: 'date', value: f.hasta || '', on: 'filtrar' })}</form>
        <div class="card">${V.tabla([{ h: 'Fecha' }, { h: 'Usuario' }, { h: 'Acción' }, { h: 'Entidad' }, { h: 'Antes' }, { h: 'Después' }], l.slice(0, 300).map(({ evento: e, autor }) => `<tr><td class="nowrap">${V.dmyHm(e.fechaHora)}</td><td>${V.esc(autor)}</td><td>${V.esc(e.accion)}${e.idError ? '<div class="small">' + V.esc(e.idError) + '</div>' : ''}</td><td>${V.esc(e.entidad)}</td><td class="small">${json(e.valoresAnteriores)}</td><td class="small">${json(e.valoresNuevos)}</td></tr>`), 'Sin eventos.')}<p class="small">${l.length} eventos</p></div>`;
    },
    acts: {
      nada() {},
      filtrar(el) { V.ui.filtroAudit = V.datos(el.closest('form')); clearTimeout(V._tf); V._tf = setTimeout(() => { V.refrescar(); const i = document.querySelector('[name=' + el.name + ']'); if (i) i.focus(); }, el.type === 'search' ? 250 : 0); },
      exportar() { const r = V.ejecutar(() => V.F.administracion.exportarAuditoria(V.ui.filtroAudit || {})); if (r.ok) V.descargar('auditoria.csv', r.valor, 'text/csv;charset=utf-8'); },
    },
  };

  /* ============================================================ UI-28 */
  V.vistas.configuracion = {
    render() {
      const d = V.F.administracion.configuracion();
      const c = d.fila;
      return V.cabecera('Configuración del sistema', '', '', 'Una sola instancia de ConfiguracionSistema (PD-05): al guardar, todos los módulos leen los valores nuevos.') + `<div class="grid2">
        <form class="card" data-submit="guardar" novalidate><h2>Parámetros</h2>
          ${V.campo({ label: 'Datos del emisor', name: 'datosEmisor', value: c.datosEmisor })}
          <div class="row">${V.campo({ label: 'Umbral de descuento (%)', name: 'umbralDescuento', value: c.umbralDescuento, hint: 'Por encima decide el Superadministrador (CU-09).' })}${V.campo({ label: 'Umbral de importe alto (EUR)', name: 'umbralImporteAlto', value: c.umbralImporteAlto, hint: 'Retiene facturas puntuales y operaciones (FR-13).' })}</div>
          <div class="row">${V.campo({ label: 'Vencimiento general (días)', name: 'vencimientoGeneralDias', type: 'number', value: c.vencimientoGeneralDias })}${V.campo({ label: 'Conservación de informes (días)', name: 'diasConservacionInformes', type: 'number', value: c.diasConservacionInformes })}</div>
          <div class="row">${V.campo({ label: 'Recordatorio previo (días antes)', name: 'diasRecordatorioPrevio', type: 'number', value: c.diasRecordatorioPrevio })}${V.campo({ label: 'Aviso de vencimiento (días después)', name: 'diasRecordatorioVencimiento', type: 'number', value: c.diasRecordatorioVencimiento })}${V.campo({ label: 'Frecuencia de avisos de impago (días)', name: 'frecuenciaAvisoImpagoDias', type: 'number', value: c.frecuenciaAvisoImpagoDias })}</div>
          ${V.campo({ label: 'Dominio corporativo', name: 'dominioCorporativo', value: c.dominioCorporativo })}
          ${V.campo({ label: 'Funciones inteligentes activas', name: 'funcionesInteligentesActivas', type: 'switch', value: c.funcionesInteligentesActivas, hint: 'Desactivadas por defecto (CU-36).' })}
          <div class="btnbar end"><button class="btn p">Guardar configuración</button></div></form>
        <div><section class="card"><h2>Series de facturación</h2>${V.tabla([{ h: 'Serie' }, { h: 'Prefijo' }, { h: 'Último número' }], d.series.map((s) => `<tr><td>${V.esc(s.codigo)}</td><td>${V.esc(s.prefijo)}</td><td>${s.ultimoNumero}</td></tr>`))}
          <form class="row" data-submit="serie" novalidate>${V.campo({ label: 'Nuevo prefijo', name: 'prefijo', ph: 'R2026-' })}<button class="btn" style="margin-top:24px">Crear serie</button></form></section>
        <section class="card"><h2>Impuestos</h2>${V.tabla([{ h: 'Nombre' }, { h: 'Porcentaje' }], d.impuestos.map((i) => `<tr><td>${V.esc(i.nombre)}</td><td>${V.esc(i.porcentaje)} %</td></tr>`))}
          <form class="row" data-submit="impuesto" novalidate>${V.campo({ label: 'Nombre', name: 'nombre', cls: 'grow' })}${V.campo({ label: '%', name: 'porcentaje' })}<button class="btn" style="margin-top:24px">Añadir</button></form></section>
        <section class="card"><h2>Tabla de tarifas</h2><p class="small">Se usa en las revisiones anuales; no cambia facturas emitidas (FR-17).</p>${V.tabla([{ h: 'Facturación anual' }, { h: 'Precio', r: 1 }, { h: '' }], d.rangos.map((r) => `<tr><td>${V.din(r.facturacionMinima)} – ${r.facturacionMaxima ? V.din(r.facturacionMaxima) : 'sin límite'}</td><td class="r">${V.din(r.precio, true)}</td><td class="r"><button class="btn sm" data-act="precio" data-id="${r.id}" data-p="${r.precio.formatear()}">Cambiar</button></td></tr>`))}</section></div></div>`;
    },
    acts: {
      guardar(form) { V.limpiarErrores(form); const r = V.ejecutar(() => V.F.administracion.guardarConfiguracion(V.datos(form)), form); if (r.ok) { V.refrescar(); V.aviso(r.valor.length ? 'Configuración guardada: ' + r.valor.join(', ') + '.' : 'Sin cambios.'); } },
      serie(form) { V.limpiarErrores(form); if (V.ejecutar(() => V.F.administracion.guardarSerie(V.datos(form)), form).ok) { V.refrescar(); V.aviso('Serie creada.'); } },
      impuesto(form) { V.limpiarErrores(form); if (V.ejecutar(() => V.F.administracion.guardarImpuesto(V.datos(form)), form).ok) { V.refrescar(); V.aviso('Impuesto añadido.'); } },
      precio(el) { V.dialogo({ titulo: 'Cambiar precio del rango', cuerpo: V.campo({ label: 'Precio mensual (EUR)', name: 'precio', value: el.dataset.p }), pie: '<button class="btn" data-act="close">Cancelar</button><button class="btn p" data-act="ok">Guardar</button>', acts: { ok(b) { const m = b.closest('.modal'); if (V.ejecutar(() => V.F.administracion.guardarRangoTarifa(el.dataset.id, m.querySelector('[name=precio]').value), m).ok) { V.cerrarDialogo(); V.refrescar(); } } } }); },
    },
  };

  V.ruta('#/aprobaciones', 'aprobaciones', 'UI-10');
  V.ruta('#/dashboard', 'dashboard', 'UI-20');
  V.ruta('#/objetivos', 'objetivos', 'UI-21');
  V.ruta('#/alertas', 'alertas', 'UI-22');
  V.ruta('#/plantillas', 'plantillas', 'UI-23');
  V.ruta('#/usuarios', 'usuarios', 'UI-24');
  V.ruta('#/accion-masiva', 'accionMasiva', 'UI-25');
  V.ruta('#/monitorizacion', 'monitorizacion', 'UI-26');
  V.ruta('#/auditoria', 'auditoria', 'UI-27');
  V.ruta('#/configuracion', 'configuracion', 'UI-28');
})();
